import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Mail,
  MessageCircle,
  Filter,
  Search,
  RotateCcw,
  Check,
  X,
  Eye,
  Settings2,
  Sliders,
  Calendar,
  DollarSign,
  Package,
  FileText,
  Users,
  AlertCircle,
  Inbox,
  ArrowRight,
  Shield,
  Radio,
  Share2
} from 'lucide-react';
import {
  NotificationMessage,
  NotificationDeliveryLog,
  NotificationTemplate,
  UserNotificationPreference,
  NotificationOverviewStats,
  NotificationEventDefinition,
  NotificationChannel,
  NotificationPriority,
  Patient,
  Branch,
  User
} from '../../types/dental';
import { api } from '../../services/api';

interface NotificationsViewProps {
  currentUser: User;
  branches: Branch[];
  patients: Patient[];
  activeBranchId?: string;
  onSelectPatient?: (patientId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  currentUser,
  branches,
  patients,
  activeBranchId,
  onSelectPatient
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'feed' | 'logs' | 'templates' | 'preferences' | 'dispatcher'>('feed');

  // Main State
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationDeliveryLog[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [preferences, setPreferences] = useState<UserNotificationPreference | null>(null);
  const [stats, setStats] = useState<NotificationOverviewStats | null>(null);
  const [eventDefinitions, setEventDefinitions] = useState<NotificationEventDefinition[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Filters for feed
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<string>('All');
  const [selectedEvent, setSelectedEvent] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Detail Modal
  const [selectedNotification, setSelectedNotification] = useState<NotificationMessage | null>(null);

  // Template Editing Modal
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    subjectTemplate: '',
    bodyTemplate: '',
    sanitizedBodyTemplate: '',
    isActive: true
  });

  // Test Dispatch Form
  const [dispatchForm, setDispatchForm] = useState({
    event: 'UpcomingAppointment',
    patientId: patients[0]?.id || '',
    branchId: activeBranchId || branches[0]?.id || '',
    channels: ['InApp', 'SMS', 'WhatsApp', 'Email'] as NotificationChannel[],
    priority: 'Normal' as NotificationPriority,
    customMessage: '',
    appointmentDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    appointmentTime: '10:00 AM'
  });
  const [dispatching, setDispatching] = useState(false);

  // Preferences User Switching
  const [selectedPrefUserId, setSelectedPrefUserId] = useState<string>(currentUser.id || 'u-admin');
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Load all data
  const loadData = async () => {
    setLoading(true);
    try {
      const [notifs, logs, tmpls, st, evs] = await Promise.all([
        api.getNotifications({ branchId: activeBranchId }),
        api.getNotificationDeliveryLogs(),
        api.getNotificationTemplates(),
        api.getNotificationStats(activeBranchId),
        api.getNotificationEvents()
      ]);

      setNotifications(notifs);
      setDeliveryLogs(logs);
      setTemplates(tmpls);
      setStats(st);
      setEventDefinitions(evs);

      // Load preferences for active user
      const userPrefs = await api.getUserNotificationPreferences(selectedPrefUserId, 'Staff');
      setPreferences(userPrefs);
    } catch (err) {
      console.error('Failed to load notification center data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBranchId]);

  // Load preferences when switching user in preference tab
  useEffect(() => {
    if (selectedPrefUserId) {
      api.getUserNotificationPreferences(selectedPrefUserId, selectedPrefUserId.startsWith('p-') ? 'Patient' : 'Staff')
        .then(setPreferences)
        .catch(console.error);
    }
  }, [selectedPrefUserId]);

  const showToast = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => setActionSuccessMessage(null), 4000);
  };

  // Mark single as read/unread
  const handleToggleRead = async (notif: NotificationMessage, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const newRead = !notif.isRead;
      await api.markNotificationRead(notif.id, newRead);
      setNotifications(prev =>
        prev.map(n => (n.id === notif.id ? { ...n, isRead: newRead, readAtUtc: newRead ? new Date().toISOString() : undefined } : n))
      );
      if (selectedNotification?.id === notif.id) {
        setSelectedNotification(prev => prev ? { ...prev, isRead: newRead } : null);
      }
      showToast(newRead ? 'Notification marked as read.' : 'Marked as unread.');
    } catch (err) {
      console.error('Failed to update read status:', err);
    }
  };

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      const count = await api.markAllNotificationsRead({ role: currentUser.role, branchId: activeBranchId });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      showToast(`Marked ${count} notifications as read.`);
      loadData();
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  // Manual Retry for a Delivery Log
  const handleRetryDelivery = async (logId: string) => {
    try {
      const result = await api.retryNotificationDelivery(logId);
      if (result.success) {
        setDeliveryLogs(prev =>
          prev.map(l => (l.id === logId ? { ...l, status: 'Delivered', attemptCount: result.attemptCount } : l))
        );
        showToast(result.message || 'Delivery successfully redelivered!');
        loadData();
      }
    } catch (err) {
      console.error('Failed to retry delivery:', err);
    }
  };

  // Save Template
  const handleSaveTemplate = async () => {
    if (!editingTemplate) return;
    try {
      const updated = await api.saveNotificationTemplate({
        id: editingTemplate.id,
        event: editingTemplate.event,
        channel: editingTemplate.channel,
        name: templateForm.name,
        subjectTemplate: templateForm.subjectTemplate,
        bodyTemplate: templateForm.bodyTemplate,
        sanitizedBodyTemplate: templateForm.sanitizedBodyTemplate,
        isActive: templateForm.isActive
      });

      setTemplates(prev => prev.map(t => (t.id === updated.id ? updated : t)));
      setEditingTemplate(null);
      showToast('Notification template updated successfully.');
    } catch (err) {
      console.error('Failed to save template:', err);
    }
  };

  // Save Preferences
  const handleSavePreferences = async () => {
    if (!preferences) return;
    setSavingPrefs(true);
    try {
      const updated = await api.saveUserNotificationPreferences(preferences);
      setPreferences(updated);
      showToast('Notification preferences saved successfully.');
    } catch (err) {
      console.error('Failed to save preferences:', err);
    } finally {
      setSavingPrefs(false);
    }
  };

  // Test Dispatch
  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatching(true);
    try {
      const pat = patients.find(p => p.id === dispatchForm.patientId);
      const br = branches.find(b => b.id === dispatchForm.branchId);

      const result = await api.dispatchNotification({
        event: dispatchForm.event,
        patientId: dispatchForm.patientId,
        branchId: dispatchForm.branchId,
        channels: dispatchForm.channels,
        priority: dispatchForm.priority,
        customMessage: dispatchForm.customMessage || undefined,
        parameters: {
          PatientName: pat ? `${pat.firstName} ${pat.lastName}` : 'Patient',
          PatientNumber: pat?.patientNumber || 'PT-2026-0001',
          AppointmentDate: dispatchForm.appointmentDate,
          AppointmentTime: dispatchForm.appointmentTime,
          DentistName: currentUser.name,
          BranchName: br?.name || 'Apex Dental Hospital Flagship',
          BranchAddress: br?.address || 'Colombo 02',
          ClinicPhone: br?.phone || '+94 11 234 5678'
        }
      });

      showToast(`Notification dispatched successfully via ${result.channels.join(', ')}!`);
      setActiveTab('feed');
      loadData();
    } catch (err) {
      console.error('Failed to dispatch notification:', err);
    } finally {
      setDispatching(false);
    }
  };

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      if (showUnreadOnly && n.isRead) return false;
      if (selectedChannel !== 'All' && !n.channels.includes(selectedChannel as NotificationChannel)) return false;
      if (selectedEvent !== 'All' && n.event !== selectedEvent) return false;
      if (selectedStatus !== 'All' && n.status !== selectedStatus) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchTitle = n.title.toLowerCase().includes(q);
        const matchMsg = n.message.toLowerCase().includes(q);
        const matchPat = n.patientName?.toLowerCase().includes(q);
        if (!matchTitle && !matchMsg && !matchPat) return false;
      }
      return true;
    });
  }, [notifications, showUnreadOnly, selectedChannel, selectedEvent, selectedStatus, searchQuery]);

  const channelIcons: Record<NotificationChannel, any> = {
    InApp: Bell,
    Email: Mail,
    SMS: Smartphone,
    WhatsApp: MessageCircle
  };

  const getEventBadgeColor = (category: string) => {
    switch (category) {
      case 'Appointments': return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'Clinical': return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'Billing': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Inventory': return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-purple-50 text-purple-700 border-purple-200';
    }
  };

  const getPriorityBadge = (priority: NotificationPriority) => {
    switch (priority) {
      case 'Urgent':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 animate-pulse">URGENT</span>;
      case 'High':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">HIGH</span>;
      case 'Normal':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">NORMAL</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">LOW</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {actionSuccessMessage && (
        <div className="fixed top-14 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-emerald-900 text-white rounded-xl shadow-xl border border-emerald-700 text-xs font-semibold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white p-6 rounded-2xl shadow-sm border border-slate-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2 bg-teal-500/20 text-teal-400 rounded-xl border border-teal-500/30">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Notifications & Communication Center</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-400/30">
              Multi-Channel Live Gateway
            </span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Centralized automated notification routing across In-App, Email, SMS, and WhatsApp Cloud API with automatic Protected Health Information (PHI) sanitization and retry management.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => loadData()}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-600 flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleMarkAllRead}
            className="px-3.5 py-2 bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <Check className="w-3.5 h-3.5" />
            Mark All Read
          </button>
          <button
            onClick={() => setActiveTab('dispatcher')}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            + Test Dispatch
          </button>
        </div>
      </div>

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Dispatched</span>
            <Send className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{stats?.totalDispatched ?? 0}</div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">+{stats?.dispatchedToday ?? 0} today</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Delivery Success</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{stats?.deliverySuccessRatePercent ?? 100}%</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Across all 4 providers</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Unread In-App</span>
            <Bell className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-indigo-900">{stats?.unreadInAppCount ?? 0}</div>
            <div className="text-[11px] text-indigo-500 font-medium mt-0.5">Awaiting staff review</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Pending Retries</span>
            <RotateCcw className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-900">{stats?.pendingRetryCount ?? 0}</div>
            <div className="text-[11px] text-amber-600 font-medium mt-0.5">Exponential backoff active</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Privacy Shield</span>
            <ShieldCheck className="w-4 h-4 text-teal-600" />
          </div>
          <div>
            <div className="text-sm font-bold text-teal-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Active
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">PHI Sanitization on external channels</div>
          </div>
        </div>
      </div>

      {/* Provider Status Pill Strip */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700">
          <Share2 className="w-3.5 h-3.5 text-slate-500" />
          <span>Gateway Health:</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {stats?.providerStatus?.map(p => (
            <div key={p.channel} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-semibold text-slate-800">{p.channel}:</span>
              <span className="text-slate-500">{p.providerName}</span>
              <span className="text-[10px] text-slate-400 font-mono">({p.latencyMs}ms)</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('feed')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'feed'
              ? 'border-teal-700 text-teal-900 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Inbox className="w-4 h-4" />
          Live Feed & History ({filteredNotifications.length})
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'logs'
              ? 'border-teal-700 text-teal-900 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Clock className="w-4 h-4" />
          Delivery Logs & Retry Engine ({deliveryLogs.length})
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'templates'
              ? 'border-teal-700 text-teal-900 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          Template Management ({templates.length})
        </button>

        <button
          onClick={() => setActiveTab('preferences')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'preferences'
              ? 'border-teal-700 text-teal-900 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Sliders className="w-4 h-4" />
          User & Patient Preferences
        </button>

        <button
          onClick={() => setActiveTab('dispatcher')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'dispatcher'
              ? 'border-teal-700 text-teal-900 bg-teal-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Send className="w-4 h-4" />
          Dispatch Simulator
        </button>
      </div>

      {/* TAB 1: Live Feed & History */}
      {activeTab === 'feed' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search notifications by title, patient, or body..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-teal-600 focus:outline-none"
                />
              </div>

              {/* Channel Filter */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                {['All', 'InApp', 'WhatsApp', 'SMS', 'Email'].map(ch => (
                  <button
                    key={ch}
                    onClick={() => setSelectedChannel(ch)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      selectedChannel === ch ? 'bg-white text-teal-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              {/* Event Filter */}
              <select
                value={selectedEvent}
                onChange={e => setSelectedEvent(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 font-medium"
              >
                <option value="All">All Events (16)</option>
                {eventDefinitions.map(ev => (
                  <option key={ev.eventKey} value={ev.eventKey}>
                    {ev.displayName}
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 font-medium"
              >
                <option value="All">All Statuses</option>
                <option value="Delivered">Delivered</option>
                <option value="Sent">Sent</option>
                <option value="Retrying">Retrying</option>
                <option value="PartiallyFailed">Partially Failed</option>
                <option value="Failed">Failed</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-slate-600 font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showUnreadOnly}
                  onChange={e => setShowUnreadOnly(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                Unread only
              </label>
            </div>
          </div>

          {/* Notifications List */}
          {filteredNotifications.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-xs">
              <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">No notifications match your filters</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try clearing your search query, selecting "All" channels, or trigger a test dispatch to preview outgoing messages.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedChannel('All');
                  setSelectedEvent('All');
                  setSelectedStatus('All');
                  setShowUnreadOnly(false);
                }}
                className="mt-3 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredNotifications.map(notif => {
                const eventDef = eventDefinitions.find(e => e.eventKey === notif.event);
                const category = eventDef?.category || 'General';

                return (
                  <div
                    key={notif.id}
                    onClick={() => setSelectedNotification(notif)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      notif.isRead
                        ? 'bg-white border-slate-200/80 hover:border-slate-300'
                        : 'bg-teal-50/30 border-teal-200/80 shadow-2xs hover:border-teal-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start gap-3">
                        {/* Status Icon */}
                        <div className="mt-0.5 shrink-0">
                          {!notif.isRead ? (
                            <span className="w-2.5 h-2.5 rounded-full bg-teal-600 inline-block ring-4 ring-teal-100" />
                          ) : (
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" />
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getEventBadgeColor(category)}`}>
                              {eventDef?.displayName || notif.event}
                            </span>
                            {getPriorityBadge(notif.priority)}
                            <h4 className="text-xs font-bold text-slate-900">{notif.title}</h4>
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-500">
                            {notif.patientName && (
                              <span className="flex items-center gap-1 font-semibold text-slate-700">
                                <Users className="w-3 h-3 text-slate-400" />
                                {notif.patientName}
                              </span>
                            )}
                            {notif.branchName && (
                              <span className="text-slate-400">· {notif.branchName}</span>
                            )}
                            <span className="text-slate-400">· {new Date(notif.createdAtUtc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {notif.isSanitized && (
                              <span className="flex items-center gap-1 text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200/60">
                                <ShieldCheck className="w-3 h-3 text-teal-600" />
                                PHI Protected
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Meta and Channel Badges */}
                      <div className="flex items-center gap-3 sm:flex-col sm:items-end justify-between shrink-0">
                        <div className="flex items-center gap-1.5">
                          {notif.channels.map(ch => {
                            const IconComponent = channelIcons[ch] || Bell;
                            return (
                              <span
                                key={ch}
                                title={`Delivered via ${ch}`}
                                className="p-1 rounded bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                <IconComponent className="w-3 h-3" />
                              </span>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={e => handleToggleRead(notif, e)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline"
                          >
                            {notif.isRead ? 'Mark Unread' : 'Mark Read'}
                          </button>
                          <span className="text-slate-300">|</span>
                          <span className="text-[11px] text-slate-400">Details ➔</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Delivery Logs & Retry Engine */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Multi-Channel Delivery Audit Trail</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time transport logs across SignalR WebSocket, Twilio SMS, Meta WhatsApp Cloud API, and SendGrid SMTP.
              </p>
            </div>
            <button
              onClick={() => loadData()}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Logs
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Event & Message</th>
                  <th className="py-2.5 px-4">Channel & Provider</th>
                  <th className="py-2.5 px-4">Recipient</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Attempts</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deliveryLogs.map(log => {
                  const ChannelIcon = channelIcons[log.channel] || Bell;
                  const isRetryingOrFailed = log.status === 'Retrying' || log.status === 'Failed';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        <div>{log.event}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{log.notificationMessageKey}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <ChannelIcon className="w-3.5 h-3.5 text-slate-500" />
                          <span className="font-semibold text-slate-700">{log.channel}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{log.provider}</div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {log.recipient}
                      </td>

                      <td className="py-3 px-4">
                        {log.status === 'Delivered' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            DELIVERED
                          </span>
                        )}
                        {log.status === 'Retrying' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
                            <RotateCcw className="w-3 h-3 text-amber-600" />
                            RETRYING ({log.attemptCount}/{log.maxRetries})
                          </span>
                        )}
                        {log.status === 'Failed' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            <AlertCircle className="w-3 h-3 text-rose-600" />
                            FAILED
                          </span>
                        )}
                        {log.status === 'Queued' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800 border border-blue-200">
                            <Clock className="w-3 h-3 text-blue-600" />
                            QUEUED
                          </span>
                        )}
                        {log.errorMessage && (
                          <div className="text-[10px] text-rose-600 mt-1 max-w-[200px] truncate" title={log.errorMessage}>
                            {log.errorMessage}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {log.attemptCount} / {log.maxRetries}
                      </td>

                      <td className="py-3 px-4 text-[11px] text-slate-500">
                        {new Date(log.sentAtUtc || log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        {isRetryingOrFailed ? (
                          <button
                            onClick={() => handleRetryDelivery(log.id)}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-md text-[11px] shadow-2xs transition-colors flex items-center gap-1 ml-auto"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Retry Now
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Verified ✓</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Template Management */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-teal-50 p-4 rounded-xl border border-teal-200 text-xs text-teal-900 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-teal-950">Protected Health Information (PHI) Privacy Policy</h4>
              <p className="mt-0.5 text-teal-800 leading-relaxed">
                External notification channels (SMS and WhatsApp) transmit outside encrypted clinical firewalls. All notification templates are automatically scanned by the Medical Privacy Redactor to ensure specific dental diagnosis terms and prescriptions are safely substituted with privacy-safe generic visit language.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map(tmpl => {
              const eventDef = eventDefinitions.find(e => e.eventKey === tmpl.event);

              return (
                <div key={tmpl.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getEventBadgeColor(eventDef?.category || '')}`}>
                        {eventDef?.displayName || tmpl.event}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">{tmpl.channel}</span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 mb-1">{tmpl.name}</h4>
                    <div className="text-[11px] font-medium text-slate-700 mb-2 italic">"{tmpl.subjectTemplate}"</div>

                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/60 text-[11px] text-slate-600 leading-relaxed mb-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Body Preview:</span>
                      {tmpl.bodyTemplate}
                    </div>

                    {tmpl.containsSensitiveDataWarning && (
                      <div className="flex items-center gap-1.5 p-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-semibold mb-3">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Clinical PHI terms detected (External SMS/WhatsApp will use sanitized copy)</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-mono">By: {tmpl.lastUpdatedBy}</span>
                    <button
                      onClick={() => {
                        setEditingTemplate(tmpl);
                        setTemplateForm({
                          name: tmpl.name,
                          subjectTemplate: tmpl.subjectTemplate,
                          bodyTemplate: tmpl.bodyTemplate,
                          sanitizedBodyTemplate: tmpl.sanitizedBodyTemplate,
                          isActive: tmpl.isActive
                        });
                      }}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors"
                    >
                      Edit Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: User & Patient Notification Preferences */}
      {activeTab === 'preferences' && preferences && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Notification & Consent Preferences</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure delivery channel opt-ins, quiet hours, and event subscription matrix.
              </p>
            </div>

            {/* Recipient User Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Configuring for:</span>
              <select
                value={selectedPrefUserId}
                onChange={e => setSelectedPrefUserId(e.target.value)}
                className="p-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 bg-white"
              >
                <optgroup label="Staff Practitioners">
                  <option value="u-admin">Dr. Rohan Wickramasinghe (Clinic Owner)</option>
                  <option value="u-endo">Dr. Sarah Mitchell (Endodontist)</option>
                  <option value="u-ortho">Dr. David Chen (Orthodontist)</option>
                  <option value="u-general">Dr. Ananya Sharma (General Dentist)</option>
                  <option value="u-reception">Nadeeka Fernando (Head Receptionist)</option>
                </optgroup>
                <optgroup label="Patients">
                  {patients.slice(0, 5).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.patientNumber})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Master Channel Toggles */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Allowed Delivery Channels</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'inAppEnabled', label: 'In-App Alerts', icon: Bell, enabled: preferences.inAppEnabled },
                { key: 'smsEnabled', label: 'SMS Notifications', icon: Smartphone, enabled: preferences.smsEnabled },
                { key: 'whatsappEnabled', label: 'WhatsApp Messages', icon: MessageCircle, enabled: preferences.whatsappEnabled },
                { key: 'emailEnabled', label: 'Email Summaries', icon: Mail, enabled: preferences.emailEnabled }
              ].map(ch => {
                const IconComponent = ch.icon;
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() => setPreferences({ ...preferences, [ch.key]: !ch.enabled })}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                      ch.enabled ? 'bg-teal-50/50 border-teal-300 text-teal-900' : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <IconComponent className={`w-4 h-4 ${ch.enabled ? 'text-teal-700' : 'text-slate-400'}`} />
                      <span className="text-xs font-bold">{ch.label}</span>
                    </div>
                    <span className={`w-3 h-3 rounded-full ${ch.enabled ? 'bg-teal-600' : 'bg-slate-300'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Do Not Disturb (DND) / Quiet Hours */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Do Not Disturb (Quiet Hours)</h4>
                <p className="text-[11px] text-slate-500">Hold non-urgent SMS and WhatsApp messages during nighttime.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.doNotDisturbEnabled}
                  onChange={e => setPreferences({ ...preferences, doNotDisturbEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
              </label>
            </div>

            {preferences.doNotDisturbEnabled && (
              <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 pt-2 border-t border-slate-200/80">
                <div className="flex items-center gap-1.5">
                  <span>From:</span>
                  <input
                    type="time"
                    value={preferences.doNotDisturbStart || '21:00'}
                    onChange={e => setPreferences({ ...preferences, doNotDisturbStart: e.target.value })}
                    className="p-1 border border-slate-300 rounded bg-white text-xs"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span>To:</span>
                  <input
                    type="time"
                    value={preferences.doNotDisturbEnd || '08:00'}
                    onChange={e => setPreferences({ ...preferences, doNotDisturbEnd: e.target.value })}
                    className="p-1 border border-slate-300 rounded bg-white text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Event Subscription Matrix */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Notification Event Subscriptions (16 Events)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {eventDefinitions.map(ev => {
                const isSubscribed = preferences.eventSettings[ev.eventKey] ?? true;

                return (
                  <label
                    key={ev.eventKey}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer select-none"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{ev.displayName}</span>
                      <span className="block text-[10px] text-slate-400">{ev.category}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSubscribed}
                      onChange={e => {
                        const updatedEvents = { ...preferences.eventSettings, [ev.eventKey]: e.target.checked };
                        setPreferences({ ...preferences, eventSettings: updatedEvents });
                      }}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Save Button */}
          <div className="pt-2 flex justify-end">
            <button
              onClick={handleSavePreferences}
              disabled={savingPrefs}
              className="px-5 py-2.5 bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              {savingPrefs ? 'Saving Changes...' : 'Save Preferences'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: Dispatch Simulator */}
      {activeTab === 'dispatcher' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 max-w-3xl">
          <div>
            <h3 className="text-base font-bold text-slate-900">Notification Dispatch Simulator</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Trigger any of the 16 clinical or operational notification events on demand to verify template token substitution and PHI redaction.
            </p>
          </div>

          <form onSubmit={handleDispatch} className="space-y-4 text-xs">
            {/* Event Selector */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Notification Event (16 Events)</label>
              <select
                value={dispatchForm.event}
                onChange={e => setDispatchForm({ ...dispatchForm, event: e.target.value })}
                className="w-full p-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
              >
                {eventDefinitions.map(ev => (
                  <option key={ev.eventKey} value={ev.eventKey}>
                    [{ev.category}] {ev.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Patient Selection */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Patient</label>
                <select
                  value={dispatchForm.patientId}
                  onChange={e => setDispatchForm({ ...dispatchForm, patientId: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-xl text-xs bg-white"
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} ({p.patientNumber}) · {p.phone}
                    </option>
                  ))}
                </select>
              </div>

              {/* Branch Selection */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Clinic Branch</label>
                <select
                  value={dispatchForm.branchId}
                  onChange={e => setDispatchForm({ ...dispatchForm, branchId: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-xl text-xs bg-white"
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Target Delivery Channels */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Dispatch Channels</label>
              <div className="flex flex-wrap gap-2">
                {(['InApp', 'SMS', 'WhatsApp', 'Email'] as NotificationChannel[]).map(ch => {
                  const isChecked = dispatchForm.channels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        const next = isChecked
                          ? dispatchForm.channels.filter(c => c !== ch)
                          : [...dispatchForm.channels, ch];
                        setDispatchForm({ ...dispatchForm, channels: next.length ? next : ['InApp'] });
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        isChecked ? 'bg-teal-50 border-teal-300 text-teal-900 shadow-2xs' : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <Check className={`w-3.5 h-3.5 ${isChecked ? 'text-teal-700' : 'text-slate-300'}`} />
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Priority */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority</label>
              <div className="flex gap-2">
                {(['Low', 'Normal', 'High', 'Urgent'] as NotificationPriority[]).map(pr => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => setDispatchForm({ ...dispatchForm, priority: pr })}
                    className={`px-3 py-1 rounded-lg border text-xs font-semibold ${
                      dispatchForm.priority === pr ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {pr}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Notes / Simulated PHI */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Optional Custom Message / Clinical Context (Will be automatically sanitized for external SMS/WhatsApp)
              </label>
              <textarea
                rows={3}
                placeholder="Leave blank to use pre-configured event template, or input custom message..."
                value={dispatchForm.customMessage}
                onChange={e => setDispatchForm({ ...dispatchForm, customMessage: e.target.value })}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={dispatching}
                className="px-6 py-2.5 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-800 hover:to-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                {dispatching ? 'Dispatching...' : 'Transmit Notification Now'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAIL MODAL */}
      {selectedNotification && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">Notification Dossier</span>
                <h3 className="text-sm font-bold text-slate-900">{selectedNotification.title}</h3>
              </div>
              <button onClick={() => setSelectedNotification(null)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 leading-relaxed text-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Public / External Message:
                </span>
                {selectedNotification.message}
              </div>

              {selectedNotification.secureDetailsJson && (
                <div className="p-3 bg-teal-50/60 rounded-xl border border-teal-200 text-teal-900">
                  <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                    Internal Clinical Details (EMR Staff Only):
                  </span>
                  <pre className="text-[11px] font-mono whitespace-pre-wrap">{selectedNotification.secureDetailsJson}</pre>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <div><span className="font-semibold text-slate-800">Event:</span> {selectedNotification.event}</div>
                <div><span className="font-semibold text-slate-800">Target Role:</span> {selectedNotification.targetRole || 'All'}</div>
                <div><span className="font-semibold text-slate-800">Branch:</span> {selectedNotification.branchName || 'Central'}</div>
                <div><span className="font-semibold text-slate-800">Created:</span> {new Date(selectedNotification.createdAtUtc).toLocaleString()}</div>
              </div>

              {/* Delivery Logs */}
              {selectedNotification.deliveryLogs && selectedNotification.deliveryLogs.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-slate-700 mb-1.5">Delivery Status by Channel:</h4>
                  <div className="space-y-1.5">
                    {selectedNotification.deliveryLogs.map(l => (
                      <div key={l.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-[11px] border border-slate-200/70">
                        <span className="font-semibold text-slate-800">{l.channel} ({l.provider})</span>
                        <span className="text-emerald-700 font-bold">{l.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => handleToggleRead(selectedNotification)}
                className="text-xs font-bold text-teal-800 hover:underline"
              >
                {selectedNotification.isRead ? 'Mark as Unread' : 'Mark as Read'}
              </button>
              <button
                onClick={() => setSelectedNotification(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEMPLATE EDIT MODAL */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">Template Editor</span>
                <h3 className="text-sm font-bold text-slate-900">{editingTemplate.name}</h3>
              </div>
              <button onClick={() => setEditingTemplate(null)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject Line Template</label>
                <input
                  type="text"
                  value={templateForm.subjectTemplate}
                  onChange={e => setTemplateForm({ ...templateForm, subjectTemplate: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Internal / In-App Body Template</label>
                <textarea
                  rows={3}
                  value={templateForm.bodyTemplate}
                  onChange={e => setTemplateForm({ ...templateForm, bodyTemplate: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sanitized External Template (For SMS & WhatsApp — strictly NO PHI)
                </label>
                <textarea
                  rows={3}
                  value={templateForm.sanitizedBodyTemplate}
                  onChange={e => setTemplateForm({ ...templateForm, sanitizedBodyTemplate: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600">
                <span className="font-bold text-slate-700 block mb-1">Available Tokens:</span>
                <span className="font-mono text-teal-800 select-all">
                  {'{{PatientName}}, {{AppointmentDate}}, {{AppointmentTime}}, {{DentistName}}, {{BranchName}}, {{ClinicPhone}}, {{Amount}}'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => setEditingTemplate(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTemplate}
                className="px-4 py-1.5 bg-teal-800 hover:bg-teal-900 text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
