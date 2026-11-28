import { useEffect, useState } from 'react';
import { Download, Eye, Search, Trash2, UserPlus, RefreshCw } from 'lucide-react';
import { ApiError, api } from '../api/client';
import { SeverityBadge, StatusBadge, formatDateTime } from '../components/StatusBadge';
import {
  EMERGENCY_CATEGORIES,
  EMERGENCY_STATUSES,
  SEVERITIES,
  type Emergency,
  type SecurityOfficer,
  type UserProfile,
} from '../shared/types';

interface EmergencyManagementPageProps {
  user: UserProfile;
  onSelectEmergency: (id: number) => void;
  onRefreshNotifications: () => void;
}

export function EmergencyManagementPage({
  user,
  onSelectEmergency,
  onRefreshNotifications,
}: EmergencyManagementPageProps) {
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [officers, setOfficers] = useState<SecurityOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

  // Modals
  const [assignTarget, setAssignTarget] = useState<Emergency | null>(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState<number>(0);

  const [statusTarget, setStatusTarget] = useState<Emergency | null>(null);
  const [nextStatus, setNextStatus] = useState<string>('In Progress');
  const [statusNote, setStatusNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Emergency | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [emRes, offRes] = await Promise.all([
        api.getEmergencies({
          scope: user.role === 'SECURITY_OFFICER' ? 'assigned' : undefined,
          search: search.trim() || undefined,
          category: category !== 'ALL' ? category : undefined,
          severity: severity !== 'ALL' ? severity : undefined,
          status: status !== 'ALL' ? status : undefined,
          sort,
        }),
        api.getOfficers(),
      ]);
      setEmergencies(emRes.emergencies);
      setOfficers(offRes.officers);
      if (offRes.officers.length > 0 && selectedOfficerId === 0) {
        setSelectedOfficerId(offRes.officers[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load emergencies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [category, severity, status, sort]);

  const handleAssignSubmit = async () => {
    if (!assignTarget || !selectedOfficerId) return;
    setActionBusy(true);
    try {
      await api.assignOfficer(assignTarget.id, selectedOfficerId);
      setAssignTarget(null);
      await loadData();
      onRefreshNotifications();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to assign officer.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusSubmit = async () => {
    if (!statusTarget) return;
    setActionBusy(true);
    try {
      await api.updateEmergencyStatus(statusTarget.id, nextStatus, statusNote.trim() || undefined);
      setStatusTarget(null);
      setStatusNote('');
      await loadData();
      onRefreshNotifications();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      await api.deleteEmergency(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete emergency.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await api.downloadCsv({
        search: search.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        severity: severity !== 'ALL' ? severity : undefined,
        status: status !== 'ALL' ? status : undefined,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'CSV export failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Emergency Management</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {user.role === 'ADMIN'
              ? 'Search, filter, dispatch security officers, and manage all campus incidents.'
              : 'Review and update emergency assignments dispatched to your unit.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search emergencies"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData();
              }}
              placeholder="Search ID, title, building, reporter..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Categories</option>
            {EMERGENCY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Statuses</option>
            {EMERGENCY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Sort by date"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <button
              type="button"
              onClick={loadData}
              aria-label="Apply search"
              className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Go
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading emergency records...</div>
        ) : emergencies.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No emergencies match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Emergency ID</th>
                  <th className="py-3 px-4">Category &amp; Title</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Reporter</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Assigned Officer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {emergencies.map((em) => (
                  <tr key={em.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      <div>{em.emergencyCode}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {formatDateTime(em.createdAt)}
                      </div>
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <div className="font-medium text-slate-900">{em.title}</div>
                      <div className="text-xs text-slate-500">{em.category}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div className="font-medium text-slate-800">{em.buildingName}</div>
                      <div className="text-slate-500">
                        {em.campusLocation} · {em.floorNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div className="font-medium text-slate-800">{em.reporterName}</div>
                      <div className="text-slate-500 font-mono">{em.reporterIdCode}</div>
                    </td>
                    <td className="py-3 px-4">
                      <SeverityBadge severity={em.severity} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {em.assignedOfficerName ? (
                        <div>
                          <div className="font-medium text-slate-900">{em.assignedOfficerName}</div>
                          <div className="text-slate-500 font-mono">{em.assignedOfficerBadge}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={em.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectEmergency(em.id)}
                          aria-label={`View details for ${em.emergencyCode}`}
                          title="View Details"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {user.role === 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignTarget(em);
                              setSelectedOfficerId(
                                em.assignedOfficerId ?? officers[0]?.id ?? 0,
                              );
                            }}
                            aria-label={`Assign officer to ${em.emergencyCode}`}
                            title="Assign Officer"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setStatusTarget(em);
                            setNextStatus(em.status === 'Pending' ? 'Acknowledged' : em.status);
                          }}
                          aria-label={`Update status for ${em.emergencyCode}`}
                          title="Update Status"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>

                        {user.role === 'ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(em)}
                            aria-label={`Delete ${em.emergencyCode}`}
                            title="Delete Record"
                            className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Officer Modal */}
      {assignTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Assign Security Officer"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">
              Assign Security Officer
            </h3>
            <p className="text-xs text-slate-600">
              Dispatch an officer to{' '}
              <span className="font-mono font-semibold">{assignTarget.emergencyCode}</span> —{' '}
              {assignTarget.title}
            </p>
            <div>
              <label htmlFor="assign-select" className="block text-sm font-medium text-slate-700 mb-1">
                Select Security Officer
              </label>
              <select
                id="assign-select"
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {officers.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.fullName} ({off.badgeNumber}) · {off.assignedZone} [{off.availabilityStatus}]
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleAssignSubmit}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {actionBusy ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {statusTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update Emergency Status"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">
              Update Incident Status
            </h3>
            <p className="text-xs text-slate-600">
              Updating <span className="font-mono font-semibold">{statusTarget.emergencyCode}</span>
            </p>
            <div>
              <label htmlFor="status-select" className="block text-sm font-medium text-slate-700 mb-1">
                New Status
              </label>
              <select
                id="status-select"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {EMERGENCY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="status-note" className="block text-sm font-medium text-slate-700 mb-1">
                Response Note (Optional)
              </label>
              <textarea
                id="status-note"
                rows={3}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Add field update or resolution summary..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleStatusSubmit}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {actionBusy ? 'Saving...' : 'Save Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Emergency Deletion"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-red-700">Delete Emergency Record</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently remove{' '}
              <span className="font-mono font-semibold text-slate-900">
                {deleteTarget.emergencyCode}
              </span>{' '}
              ({deleteTarget.title})? This action will be recorded in the audit log.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                {actionBusy ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
