import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { COLLEGE_INFO, CATEGORY_META, NOTICE_CATEGORIES } from '../constants/notices';
import { useAuth } from '../context/AuthContext';
import { useNotices } from '../context/NoticeContext';
import LiveClock from '../components/common/LiveClock';
import { NoticeSkeletonGrid } from '../components/common/LoadingSpinner';
import NoticeCard from '../components/notices/NoticeCard';
import NoticeDetailModal from '../components/notices/NoticeDetailModal';
import DemoNoticesBanner from '../components/common/DemoNoticesBanner';

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const {
    activePublishedNotices,
    urgentNotices,
    recentNotices,
    isDemoData,
    fallbackReason,
    error,
    loading,
    markNoticeAsSeen,
  } = useNotices();
  const [selectedNotice, setSelectedNotice] = useState(null);

  const handleViewNotice = (notice) => {
    markNoticeAsSeen(notice.id);
    setSelectedNotice(notice);
  };

  const categoryCounts = NOTICE_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = activePublishedNotices.filter((n) => n.category === cat).length;
    return acc;
  }, {});

  return (
    <div className="space-y-16 pb-16">
      {isDemoData && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
          <DemoNoticesBanner reason={fallbackReason} error={error} />
        </div>
      )}

      {/* Hero Section */}
      <section className="gradient-hero border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-slide-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 bg-white/80 dark:bg-slate-900/80 px-3.5 py-1.5 text-xs font-bold text-brand-700 dark:text-brand-300 shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{COLLEGE_INFO.departmentName}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                Digital Notice Board{' '}
                <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-emerald-500 bg-clip-text text-transparent">
                  System
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Welcome to the official centralized college announcement portal. Access real-time
                academic schedules, examination circulars, placement drives, and campus events
                anytime and from any device—replacing traditional paper notice boards.
              </p>

              {/* Live Date & Time */}
              <div>
                <LiveClock />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/notices"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white px-6 py-3.5 text-sm font-bold shadow-lg shadow-brand-500/25 transition-all hover:-translate-y-0.5"
                >
                  <Megaphone className="h-4 w-4" />
                  <span>Browse All Notices</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {isAuthenticated ? (
                  <Link
                    to={isAdmin ? '/admin' : '/student'}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-white px-6 py-3.5 text-sm font-bold shadow-sm transition-all"
                  >
                    <LayoutDashboard className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    <span>{isAdmin ? 'Open Admin Console' : 'Open Student Dashboard'}</span>
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-white px-6 py-3.5 text-sm font-bold shadow-sm transition-all"
                  >
                    <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    <span>Student / Admin Login</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Hero Summary Illustration Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl p-6 shadow-2xl shadow-brand-900/5 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Campus Pulse
                    </p>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Live Board Overview
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      isDemoData
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isDemoData ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
                      }`}
                    />
                    {isDemoData ? 'Preview Data' : 'Live Sync'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-100 dark:border-brand-900 p-4">
                    <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                      Active Notices
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                      {activePublishedNotices.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-red-50/80 dark:bg-red-950/40 border border-red-100 dark:border-red-900 p-4">
                    <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                      Urgent Alerts
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                      {urgentNotices.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 p-4">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      Recent (48h)
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                      {recentNotices.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900 p-4">
                    <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                      Categories
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                      {NOTICE_CATEGORIES.length}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Auto-refreshing updates & automatic expiry
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-brand-500" />
                    Role-based access for Students & Administrators
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Important / Urgent Notices Section */}
      {urgentNotices.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-red-200 dark:border-red-900/70 bg-gradient-to-r from-red-50 via-rose-50/70 to-amber-50/50 dark:from-red-950/40 dark:via-slate-900 dark:to-slate-900 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-600 text-white shadow-lg shadow-red-600/25">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    Important &amp; Urgent Notices
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    High-priority announcements requiring immediate student attention
                  </p>
                </div>
              </div>
              <Link
                to="/notices"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-red-700 dark:text-red-300 hover:underline"
              >
                View all urgent notices <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {urgentNotices.slice(0, 3).map((notice) => (
                <NoticeCard key={notice.id} notice={notice} onView={handleViewNotice} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest College Announcements */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              <BellRing className="h-3.5 w-3.5" />
              Latest Updates
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              Latest College Announcements
            </h2>
          </div>
          <Link
            to="/notices"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span>View All Notices</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <NoticeSkeletonGrid count={6} />
        ) : activePublishedNotices.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
            <Megaphone className="h-10 w-10 text-slate-400 mx-auto" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No active announcements right now
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Administrators can publish new notices from the Admin Dashboard and they will appear here automatically.
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                Go to Login Portal
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activePublishedNotices.slice(0, 6).map((notice) => (
              <NoticeCard key={notice.id} notice={notice} onView={handleViewNotice} />
            ))}
          </div>
        )}
      </section>

      {/* Browse by Category */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <FolderKanban className="h-3.5 w-3.5" />
            Organized Channels
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Browse by Notice Category
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NOTICE_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category];
            return (
              <Link
                key={category}
                to={`/notices?category=${encodeURIComponent(category)}`}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm card-hover flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex rounded-xl bg-gradient-to-r ${meta.accent} px-3 py-1 text-xs font-bold text-white`}
                  >
                    {meta.short}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {categoryCounts[category] || 0} active
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {category}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    Explore notices <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <NoticeDetailModal notice={selectedNotice} onClose={() => setSelectedNotice(null)} />
    </div>
  );
}
