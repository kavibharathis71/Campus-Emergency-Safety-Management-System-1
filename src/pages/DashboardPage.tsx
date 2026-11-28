import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FilePlus2,
  Megaphone,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../api/client';
import { CategoryDoughnutChart, MonthlyTrendChart } from '../components/ChartWidgets';
import type { PageKey } from '../components/Layout';
import { SeverityBadge, StatusBadge, formatDateTime } from '../components/StatusBadge';
import type {
  Announcement,
  DashboardAnalytics,
  Emergency,
  NotificationItem,
  UserProfile,
} from '../shared/types';

interface DashboardPageProps {
  user: UserProfile;
  onNavigate: (page: PageKey) => void;
  onSelectEmergency: (id: number) => void;
  onRefreshNotifications: () => void;
}

export function DashboardPage({
  user,
  onNavigate,
  onSelectEmergency,
  onRefreshNotifications,
}: DashboardPageProps) {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const scope =
        user.role === 'STUDENT'
          ? 'mine'
          : user.role === 'SECURITY_OFFICER'
            ? 'assigned'
            : undefined;
      const [anRes, emRes, notRes, annRes] = await Promise.all([
        api.getAnalytics(),
        api.getEmergencies(scope ? { scope } : undefined),
        api.getNotifications(),
        api.getAnnouncements(),
      ]);
      setAnalytics(anRes.analytics);
      setEmergencies(emRes.emergencies);
      setNotifications(notRes.notifications.slice(0, 6));
      setAnnouncements(annRes.announcements.slice(0, 4));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user.id, user.role]);

  const handleQuickOfficerAction = async (
    emergencyId: number,
    nextStatus: 'Acknowledged' | 'In Progress' | 'Resolved',
  ) => {
    setUpdatingId(emergencyId);
    try {
      await api.updateEmergencyStatus(
        emergencyId,
        nextStatus,
        `Officer updated case to ${nextStatus} from dashboard.`,
      );
      await loadData();
      onRefreshNotifications();
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const totalCount =
    user.role === 'ADMIN' ? (analytics?.summary.total ?? emergencies.length) : emergencies.length;
  const pendingCount =
    user.role === 'ADMIN'
      ? (analytics?.summary.pending ?? 0)
      : emergencies.filter((e) => e.status === 'Pending' || e.status === 'Acknowledged').length;
  const criticalCount =
    user.role === 'ADMIN'
      ? (analytics?.summary.critical ?? 0)
      : emergencies.filter((e) => e.severity === 'Critical' && e.status !== 'Resolved').length;
  const resolvedCount =
    user.role === 'ADMIN'
      ? (analytics?.summary.resolved ?? 0)
      : emergencies.filter((e) => e.status === 'Resolved').length;

  const nonZeroCategories = (analytics?.byCategory ?? []).filter((c) => c.count > 0);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {user.role === 'ADMIN'
              ? 'Campus Safety Command Dashboard'
              : user.role === 'SECURITY_OFFICER'
                ? 'Security Officer Dispatch Console'
                : 'Student & Staff Safety Hub'}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {user.fullName} · {user.department} · Live database overview
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Report Emergency</span>
          </button>
          {user.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => onNavigate('emergencies')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <span>Manage All Cases</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{user.role === 'ADMIN' ? 'Total Emergencies' : user.role === 'SECURITY_OFFICER' ? 'Assigned Cases' : 'My Reports'}</span>
            <ShieldAlert className="h-4 w-4 text-slate-700" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Recorded in campus database</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Review</span>
            <Clock className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-orange-600 tabular-nums">
            {pendingCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Awaiting dispatch or action</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Critical Active</span>
            <AlertOctagon className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-red-600 tabular-nums">
            {criticalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">High-priority response required</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Resolved Cases</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-emerald-600 tabular-nums">
            {resolvedCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Closed &amp; verified safe</div>
        </div>
      </div>

      {/* Charts for Admin & Officer */}
      {user.role !== 'STUDENT' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900">
                  Emergency Distribution
                </h3>
                <p className="text-xs text-slate-500">Incidents grouped by safety category</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline"
              >
                Full Analytics
              </button>
            </div>
            {nonZeroCategories.length > 0 ? (
              <CategoryDoughnutChart
                labels={nonZeroCategories.map((c) => c.category)}
                data={nonZeroCategories.map((c) => c.count)}
                ariaLabel="Emergency Distribution by Category"
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                No emergency records available yet.
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="mb-4">
              <h3 className="font-display font-semibold text-base text-slate-900">
                Monthly Emergency Trend
              </h3>
              <p className="text-xs text-slate-500">Reported vs. resolved incidents by month</p>
            </div>
            {analytics.monthlyTrend.length > 0 ? (
              <MonthlyTrendChart
                months={analytics.monthlyTrend.map((m) => m.month)}
                reported={analytics.monthlyTrend.map((m) => m.count)}
                resolved={analytics.monthlyTrend.map((m) => m.resolvedCount)}
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                No monthly trend data yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Emergency Reports + Side Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Reports Table */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900">
                {user.role === 'SECURITY_OFFICER'
                  ? 'My Assigned Emergencies'
                  : user.role === 'STUDENT'
                    ? 'My Recent Emergency Reports'
                    : 'Recent Emergency Reports'}
              </h3>
              <p className="text-xs text-slate-500">
                Click any emergency ID or title to inspect timeline and notes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(user.role === 'STUDENT' ? 'my-reports' : 'emergencies')}
              className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline"
            >
              View All
            </button>
          </div>

          {emergencies.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600 mb-3">No emergency reports found in this view.</p>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Submit Emergency Report
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Incident</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Status</th>
                    {user.role === 'SECURITY_OFFICER' && <th className="py-3 px-4">Quick Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {emergencies.slice(0, 6).map((em) => (
                    <tr key={em.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectEmergency(em.id)}
                          className="font-semibold text-slate-900 hover:underline"
                        >
                          {em.emergencyCode}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onSelectEmergency(em.id)}
                          className="font-medium text-slate-900 hover:underline text-left block"
                        >
                          {em.title}
                        </button>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {em.category} · {em.buildingName} · {formatDateTime(em.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <SeverityBadge severity={em.severity} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={em.status} />
                      </td>
                      {user.role === 'SECURITY_OFFICER' && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          {em.status === 'Assigned' && (
                            <button
                              type="button"
                              disabled={updatingId === em.id}
                              onClick={() => handleQuickOfficerAction(em.id, 'In Progress')}
                              className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                            >
                              Start Response
                            </button>
                          )}
                          {(em.status === 'In Progress' || em.status === 'Acknowledged') && (
                            <button
                              type="button"
                              disabled={updatingId === em.id}
                              onClick={() => handleQuickOfficerAction(em.id, 'Resolved')}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                            >
                              Mark Resolved
                            </button>
                          )}
                          {em.status === 'Resolved' && (
                            <span className="text-xs text-slate-500">Closed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Notifications + Category Breakdown or Announcements */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-slate-700" />
                <h3 className="font-display font-semibold text-base text-slate-900">
                  Latest Notifications
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-slate-700 hover:underline"
              >
                All
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">No notifications yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {n.title}
                      </span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {n.processingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {user.role === 'ADMIN' && analytics ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
                Category Breakdown
              </h3>
              <div className="space-y-2.5">
                {analytics.byCategory.map((item) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700">{item.category}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-slate-700" />
                  <h3 className="font-display font-semibold text-base text-slate-900">
                    Safety Announcements
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('announcements')}
                  className="text-xs font-medium text-slate-700 hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {announcements.map((a) => (
                  <div key={a.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="text-xs font-semibold text-slate-900">{a.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {a.announcementType} · {a.priority}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
