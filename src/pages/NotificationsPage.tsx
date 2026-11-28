import { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime } from '../components/StatusBadge';
import type { NotificationItem } from '../shared/types';

interface NotificationsPageProps {
  onSelectEmergency: (id: number) => void;
  onUnreadCountChange: (count: number) => void;
}

export function NotificationsPage({
  onSelectEmergency,
  onUnreadCountChange,
}: NotificationsPageProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      onUnreadCountChange(res.unreadCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    await api.markNotificationRead(id);
    await loadNotifications();
  };

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead();
    await loadNotifications();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Notifications &amp; Dispatch Queue
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            In-app emergency alerts processed asynchronously with live queue status tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadNotifications}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-600">No notifications in your inbox yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                  n.isRead ? 'bg-white' : 'bg-slate-50'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm ${
                        n.isRead ? 'font-medium text-slate-800' : 'font-bold text-slate-900'
                      }`}
                    >
                      {n.title}
                    </span>
                    <span className="text-xs text-slate-500">
                      · Queue: {n.processingStatus} · {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.emergencyId && (
                    <button
                      type="button"
                      onClick={() => onSelectEmergency(n.emergencyId!)}
                      className="px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Open Case
                    </button>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
