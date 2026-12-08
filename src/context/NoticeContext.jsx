import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getEffectiveNoticeStatus, subscribeToNotices } from '../services/noticeService';
import { isNoticeExpired, isNoticeScheduledFuture, isRecentNotice } from '../utils/dateUtils';
import { useAuth } from './AuthContext';
import { DEMO_NOTICES } from '../data/demoNotices';

const NoticeContext = createContext(null);

const SEEN_STORAGE_KEY = 'dnb_seen_notice_ids';

export function NoticeProvider({ children }) {
  const { isAdmin, loading: authLoading } = useAuth();
  const [notices, setNotices] = useState([]);
  const [isDemoData, setIsDemoData] = useState(false);
  const [fallbackReason, setFallbackReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seenIds, setSeenIds] = useState(() => {
    try {
      const raw = localStorage.getItem(SEEN_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (authLoading) return undefined;

    setLoading(true);
    setError('');

    const unsubscribe = subscribeToNotices({
      includeAll: isAdmin,
      onData: (items) => {
        const showPreview = !isAdmin && items.length === 0;
        setNotices(showPreview ? DEMO_NOTICES : items);
        setIsDemoData(showPreview);
        setFallbackReason(showPreview ? 'empty' : '');
        setError('');
        setLoading(false);
      },
      onError: (err) => {
        setError(err?.message || 'Failed to load notices from the server.');
        const showPreview = !isAdmin;
        setNotices(showPreview ? DEMO_NOTICES : []);
        setIsDemoData(showPreview);
        setFallbackReason(
          showPreview ? err?.code || 'error' : ''
        );
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [isAdmin, authLoading]);

  const activePublishedNotices = useMemo(() => {
    return notices.filter(
      (n) =>
        (n.status === 'Active' || n.status === 'published') &&
        !isNoticeExpired(n.expiryDate) &&
        !isNoticeScheduledFuture(n.publishedDate)
    );
  }, [notices]);

  const urgentNotices = useMemo(
    () => activePublishedNotices.filter((n) => n.priority === 'High'),
    [activePublishedNotices]
  );

  const recentNotices = useMemo(
    () => activePublishedNotices.filter((n) => isRecentNotice(n.publishedDate, n.createdAt)),
    [activePublishedNotices]
  );

  const unreadNotices = useMemo(
    () => recentNotices.filter((n) => !seenIds.includes(n.id)),
    [recentNotices, seenIds]
  );

  const markNoticeAsSeen = (noticeId) => {
    if (!noticeId) return;
    setSeenIds((prev) => {
      if (prev.includes(noticeId)) return prev;
      const updated = [...prev.slice(-100), noticeId];
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const markAllRecentAsSeen = () => {
    const recentIds = recentNotices.map((n) => n.id);
    setSeenIds((prev) => {
      const merged = Array.from(new Set([...prev, ...recentIds])).slice(-150);
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    });
  };

  const stats = useMemo(() => {
    const active = notices.filter((n) => getEffectiveNoticeStatus(n) === 'Active');
    const expired = notices.filter((n) => getEffectiveNoticeStatus(n) === 'Expired');
    const urgent = active.filter((n) => n.priority === 'High');
    return {
      totalAll: notices.length,
      totalPublished: notices.length,
      totalActive: active.length,
      totalUrgent: urgent.length,
      totalExpired: expired.length,
    };
  }, [notices]);

  return (
    <NoticeContext.Provider
      value={{
        notices,
        isDemoData,
        fallbackReason,
        activePublishedNotices,
        urgentNotices,
        recentNotices,
        unreadNotices,
        loading,
        error,
        stats,
        markNoticeAsSeen,
        markAllRecentAsSeen,
      }}
    >
      {children}
    </NoticeContext.Provider>
  );
}

export function useNotices() {
  const ctx = useContext(NoticeContext);
  if (!ctx) throw new Error('useNotices must be used within NoticeProvider');
  return ctx;
}
