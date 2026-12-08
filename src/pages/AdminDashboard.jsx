import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CATEGORY_META,
  NOTICE_CATEGORIES,
  PRIORITY_META,
} from '../constants/notices';
import { useAuth } from '../context/AuthContext';
import { useNotices } from '../context/NoticeContext';
import { subscribeToUsers } from '../services/authService';
import { deleteFeedback, subscribeToFeedback } from '../services/feedbackService';
import {
  createNotice,
  deleteNotice,
  getEffectiveNoticeStatus,
  toggleNoticeStatus,
  updateNotice,
} from '../services/noticeService';
import { getAttachmentURL, isImageAttachment } from '../utils/attachmentUtils';
import { formatReadableDate } from '../utils/dateUtils';
import { filterNotices } from '../utils/filterNotices';
import NoticeFormModal from '../components/admin/NoticeFormModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import DashboardLayout from '../components/layout/DashboardLayout';
import NoticeDetailModal from '../components/notices/NoticeDetailModal';

export default function AdminDashboard() {
  const { userProfile } = useAuth();
  const { notices, stats, loading, error } = useNotices();

  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [viewingNotice, setViewingNotice] = useState(null);
  const [confirmDeleteNotice, setConfirmDeleteNotice] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionBanner, setActionBanner] = useState('');
  const [actionError, setActionError] = useState('');

  const [usersList, setUsersList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  const [feedbackList, setFeedbackList] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);

  useEffect(() => {
    const unsubUsers = subscribeToUsers({
      onData: (items) => {
        setUsersList(items);
        setUsersLoading(false);
      },
      onError: () => setUsersLoading(false),
    });

    const unsubFeedback = subscribeToFeedback({
      onData: (items) => {
        setFeedbackList(items);
        setFeedbackLoading(false);
      },
      onError: () => setFeedbackLoading(false),
    });

    return () => {
      unsubUsers();
      unsubFeedback();
    };
  }, []);

  const showToast = (msg) => {
    setActionError('');
    setActionBanner(msg);
    setTimeout(() => setActionBanner(''), 4000);
  };

  const showError = (msg) => {
    setActionBanner('');
    setActionError(msg);
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'manage', label: 'Manage Notices', icon: Layers, badge: stats.totalAll },
    { id: 'users', label: 'Registered Users', icon: Users, badge: usersList.length },
    { id: 'feedback', label: 'Student Feedback', icon: MessageSquare, badge: feedbackList.length },
  ];

  const filteredNotices = useMemo(() => {
    const base = filterNotices(notices, {
      searchQuery,
      category: selectedCategory,
    });
    return base.filter((n) => {
      if (selectedStatus === 'All') return true;
      return getEffectiveNoticeStatus(n) === selectedStatus;
    });
  }, [notices, searchQuery, selectedCategory, selectedStatus]);

  const categoryBreakdown = useMemo(() => {
    return NOTICE_CATEGORIES.map((cat) => ({
      category: cat,
      count: notices.filter((n) => n.category === cat).length,
      meta: CATEGORY_META[cat],
    }));
  }, [notices]);

  const handleOpenCreate = () => {
    setEditingNotice(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (notice) => {
    setEditingNotice(notice);
    setFormOpen(true);
  };

  const handleSaveNotice = async (formData) => {
    if (editingNotice) {
      await updateNotice(editingNotice.id, formData);
      showToast('Notice updated successfully.');
    } else {
      await createNotice(formData, userProfile);
      showToast('New notice published.');
    }
  };

  const handleToggleStatus = async (notice) => {
    try {
      const nextStatus = await toggleNoticeStatus(notice.id, getEffectiveNoticeStatus(notice));
      showToast(
        nextStatus === 'Active' ? 'Notice marked as Active.' : 'Notice marked as Expired.'
      );
    } catch (err) {
      showError(err?.message || 'Unable to change notice status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteNotice) return;
    setDeleting(true);
    try {
      await deleteNotice(confirmDeleteNotice);
      setConfirmDeleteNotice(null);
      showToast('Notice permanently deleted.');
    } catch (err) {
      setConfirmDeleteNotice(null);
      showError(err?.message || 'Failed to delete notice.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteFeedback = async (id) => {
    try {
      await deleteFeedback(id);
      showToast('Feedback entry removed.');
    } catch (err) {
      showError(err?.message || 'Failed to delete feedback.');
    }
  };

  return (
    <DashboardLayout
      title="Administrator Dashboard"
      subtitle="Add, edit, delete, and manage college notices, attachments & users"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-900 via-brand-950 to-indigo-950 text-white p-6 shadow-xl">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-300">
              Admin Control Center
            </p>
            <h2 className="font-display text-2xl font-extrabold mt-0.5">
              Manage Campus Announcements
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Signed in as {userProfile?.fullName || userProfile?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-500 hover:from-brand-600 hover:to-indigo-600 text-white px-5 py-3 text-sm font-bold shadow-lg shadow-brand-500/30 transition-all hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Notice</span>
          </button>
        </div>

        {actionBanner && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300 animate-fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{actionBanner}</span>
          </div>
        )}

        {(error || actionError) && (
          <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
            {actionError || error}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Total Notices
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-brand-600 dark:text-brand-400">
                  {stats.totalAll}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Active Notices
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {stats.totalActive}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Expired Notices
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                  {stats.totalExpired}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Urgent (High)
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-red-600 dark:text-red-400">
                  {stats.totalUrgent}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm col-span-2 lg:col-span-1">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Registered Users
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {usersList.length}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Category Distribution */}
              <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Notices by Category
                </h3>
                <div className="space-y-3">
                  {categoryBreakdown.map(({ category, count, meta }) => {
                    const pct = stats.totalAll > 0 ? Math.round((count / stats.totalAll) * 100) : 0;
                    return (
                      <div key={category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-700 dark:text-slate-300">{category}</span>
                          <span className="text-slate-500 dark:text-slate-400">{count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${meta.accent} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Latest Notices */}
              <div className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Latest Notices
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('manage')}
                    className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Manage all
                  </button>
                </div>

                {loading ? (
                  <LoadingSpinner label="Loading notices..." />
                ) : notices.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
                    No notices created yet. Click &ldquo;Add New Notice&rdquo; to publish your
                    first college circular.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notices.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {n.category} • Pub: {formatReadableDate(n.publishedDate)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(n)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-500 shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MANAGE NOTICES TAB */}
        {activeTab === 'manage' && (
          <div className="space-y-5">
            {/* Search & Filters */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm grid gap-3 md:grid-cols-12">
              <div className="md:col-span-5 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notices..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner label="Loading notices..." />
            ) : filteredNotices.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  No notices found
                </p>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 text-white px-4 py-2 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Add New Notice
                </button>
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-5">Notice</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Priority</th>
                        <th className="py-3.5 px-4">Published &amp; Expiry</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {filteredNotices.map((notice) => {
                        const effectiveStatus = getEffectiveNoticeStatus(notice);
                        const prio = PRIORITY_META[notice.priority] || PRIORITY_META.Low;
                        const catMeta =
                          CATEGORY_META[notice.category] ||
                          CATEGORY_META[NOTICE_CATEGORIES[0]];
                        const attachmentURL = getAttachmentURL(notice);
                        const isImage = isImageAttachment(
                          attachmentURL,
                          notice.attachmentName,
                          notice.attachmentType
                        );

                        return (
                          <tr
                            key={notice.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-4 px-5 max-w-xs">
                              <p className="font-bold text-slate-900 dark:text-white truncate">
                                {notice.title}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                <span className="truncate">{notice.description}</span>
                                {attachmentURL &&
                                  (isImage ? (
                                    <ImageIcon
                                      className="h-3.5 w-3.5 text-brand-500 shrink-0"
                                      title="Has image attachment"
                                    />
                                  ) : (
                                    <FileText
                                      className="h-3.5 w-3.5 text-brand-500 shrink-0"
                                      title="Has document attachment"
                                    />
                                  ))}
                              </div>
                            </td>

                            <td className="py-4 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta.badge}`}
                              >
                                {catMeta.short}
                              </span>
                            </td>

                            <td className="py-4 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${prio.badge}`}
                              >
                                {notice.priority}
                              </span>
                            </td>

                            <td className="py-4 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                              <p>Pub: {formatReadableDate(notice.publishedDate)}</p>
                              <p className="text-slate-400">
                                Exp: {formatReadableDate(notice.expiryDate)}
                              </p>
                            </td>

                            <td className="py-4 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  effectiveStatus === 'Active'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {effectiveStatus === 'Expired' && <Clock className="h-3 w-3" />}
                                {effectiveStatus}
                              </span>
                            </td>

                            <td className="py-4 px-5 whitespace-nowrap text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setViewingNotice(notice)}
                                  title="View full notice"
                                  className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(notice)}
                                  title={
                                    effectiveStatus === 'Active'
                                      ? 'Mark as Expired'
                                      : 'Mark as Active'
                                  }
                                  className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  {effectiveStatus === 'Active' ? (
                                    <EyeOff className="h-4 w-4 text-amber-500" />
                                  ) : (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(notice)}
                                  title="Edit notice"
                                  className="rounded-lg p-2 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/50"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteNotice(notice)}
                                  title="Delete notice"
                                  className="rounded-lg p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* REGISTERED USERS TAB */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Registered Users ({usersList.length})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Admin roles are assigned on the server with npm run make-admin
              </span>
            </div>

            {usersLoading ? (
              <LoadingSpinner label="Loading registered users..." />
            ) : usersList.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                No registered users yet.
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3.5 px-5">Full Name</th>
                        <th className="py-3.5 px-4">Email</th>
                        <th className="py-3.5 px-4">Department</th>
                        <th className="py-3.5 px-4">Role</th>
                        <th className="py-3.5 px-5">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {usersList.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-white">
                            {u.fullName || u.name || 'Unnamed User'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                            {u.email}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                            {u.department || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                u.role === 'admin'
                                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {u.role === 'admin' && <ShieldCheck className="h-3 w-3" />}
                              {u.role || 'user'}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400">
                            {formatReadableDate(u.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FEEDBACK TAB */}
        {activeTab === 'feedback' && (
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Student Feedback &amp; Inquiries
            </h3>

            {feedbackLoading ? (
              <LoadingSpinner label="Loading feedback..." />
            ) : feedbackList.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                No feedback submissions yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {feedbackList.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-slate-900 dark:text-white">
                          {item.subject}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          From {item.name} ({item.email}) • {item.department}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteFeedback(item.id)}
                        title="Delete feedback"
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Submitted: {formatReadableDate(item.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <NoticeFormModal
        isOpen={formOpen}
        initialNotice={editingNotice}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveNotice}
      />

      {/* Preview Detail Modal */}
      <NoticeDetailModal notice={viewingNotice} onClose={() => setViewingNotice(null)} />

      {/* Delete Confirmation Modal */}
      {confirmDeleteNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 animate-slide-up">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Delete Notice?
              </h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This action permanently deletes <strong>{confirmDeleteNotice.title}</strong>
              and cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteNotice(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white px-4 py-2 text-sm font-bold"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
