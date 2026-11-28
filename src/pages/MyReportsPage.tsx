import { useEffect, useState } from 'react';
import { Eye, FilePlus2, Search } from 'lucide-react';
import { api } from '../api/client';
import { SeverityBadge, StatusBadge, formatDateTime } from '../components/StatusBadge';
import type { Emergency } from '../shared/types';

interface MyReportsPageProps {
  onReportNew: () => void;
  onSelectEmergency: (id: number) => void;
}

export function MyReportsPage({ onReportNew, onSelectEmergency }: MyReportsPageProps) {
  const [reports, setReports] = useState<Emergency[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await api.getEmergencies({
        scope: 'mine',
        search: search.trim() || undefined,
      });
      setReports(res.emergencies);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">My Emergency Reports</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Track the dispatch progress and resolution status of reports you submitted.
          </p>
        </div>

        <button
          type="button"
          onClick={onReportNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>New Emergency Report</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search my reports"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadReports();
            }}
            placeholder="Search by emergency ID, title, or building..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={loadReports}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
        >
          Search
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading your reports...</div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">You have not submitted any emergency reports yet.</p>
            <button
              type="button"
              onClick={onReportNew}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              Report an Emergency
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Emergency ID</th>
                  <th className="py-3 px-4">Title &amp; Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Assigned Officer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reports.map((em) => (
                  <tr key={em.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      <div>{em.emergencyCode}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatDateTime(em.createdAt)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{em.title}</div>
                      <div className="text-xs text-slate-500">{em.category}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {em.buildingName} · {em.floorNumber}
                    </td>
                    <td className="py-3 px-4">
                      <SeverityBadge severity={em.severity} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {em.assignedOfficerName ?? 'Awaiting assignment'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={em.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectEmergency(em.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Track</span>
                      </button>
                    </td>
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
