import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime } from '../components/StatusBadge';
import type { AuditLog, UserProfile } from '../shared/types';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tab, setTab] = useState<'logs' | 'directory'>('logs');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getAuditLogs(), api.getUsers()])
      .then(([logRes, userRes]) => {
        setLogs(logRes.logs);
        setUsers(userRes.users);
      })
      .finally(() => setLoading(false));
  }, []);

  const kw = search.trim().toLowerCase();
  const filteredLogs = kw
    ? logs.filter((l) =>
        `${l.actorName} ${l.action} ${l.entityId} ${l.details}`.toLowerCase().includes(kw),
      )
    : logs;

  const filteredUsers = kw
    ? users.filter((u) =>
        `${u.fullName} ${u.email} ${u.personType} ${u.department} ${u.academicId}`
          .toLowerCase()
          .includes(kw),
      )
    : users;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Activity Logs &amp; Campus Directory
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            System audit trail of emergency events, dispatches, and registered students/staff.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === 'logs'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Logs ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === 'directory'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Students &amp; Staff ({users.length})
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Filter activity logs or directory"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'logs'
                ? 'Filter logs by actor, action, emergency ID...'
                : 'Filter directory by name, email, department, ID...'
            }
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading records...</div>
        ) : tab === 'logs' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-medium text-slate-900">{log.actorName}</div>
                      <div className="text-slate-500">{log.actorRole}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {log.entityType} · {log.entityId}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {u.academicId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{u.fullName}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {u.personType} {u.yearOfStudy ? `· ${u.yearOfStudy}` : ''}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{u.department}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">{u.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
