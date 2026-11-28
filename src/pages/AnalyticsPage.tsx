import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../api/client';
import {
  CategoryDoughnutChart,
  HorizontalComparisonChart,
  MonthlyTrendChart,
} from '../components/ChartWidgets';
import { EMERGENCY_CATEGORIES, type DashboardAnalytics } from '../shared/types';

export function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [category, setCategory] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.getAnalytics({
        category: category !== 'ALL' ? category : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setAnalytics(res.analytics);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [category, fromDate, toDate]);

  const handleExportCsv = () => {
    api.downloadCsv({
      category: category !== 'ALL' ? category : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const activeCategories = (analytics?.byCategory ?? []).filter((c) => c.count > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Analytics &amp; Safety Reports
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time statistical breakdown, officer response workload, CSV export, and printable
            summaries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Printer className="h-4 w-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 no-print">
        <div>
          <label htmlFor="an-cat" className="block text-xs font-medium text-slate-700 mb-1">
            Category Filter
          </label>
          <select
            id="an-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Categories</option>
            {EMERGENCY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="an-from" className="block text-xs font-medium text-slate-700 mb-1">
            From Date
          </label>
          <input
            id="an-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="an-to" className="block text-xs font-medium text-slate-700 mb-1">
            To Date
          </label>
          <input
            id="an-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {loading || !analytics ? (
        <div className="p-8 text-center text-sm text-slate-500">Computing analytics...</div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Total Incidents</div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {analytics.summary.total}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Pending / Ack</div>
              <div className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
                {analytics.summary.pending}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">In Progress</div>
              <div className="font-display text-2xl font-bold text-indigo-700 tabular-nums mt-1">
                {analytics.summary.inProgress}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Critical Active</div>
              <div className="font-display text-2xl font-bold text-red-600 tabular-nums mt-1">
                {analytics.summary.critical}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 lg:col-span-1">
              <div className="text-xs text-slate-500">Resolved</div>
              <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {analytics.summary.resolved}
              </div>
            </div>
          </div>

          {/* 4 Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
                Emergency Categories
              </h3>
              {activeCategories.length > 0 ? (
                <CategoryDoughnutChart
                  labels={activeCategories.map((c) => c.category)}
                  data={activeCategories.map((c) => c.count)}
                  ariaLabel="Emergency Categories Chart"
                />
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  No records match filter.
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
                Monthly Emergency Trends
              </h3>
              {analytics.monthlyTrend.length > 0 ? (
                <MonthlyTrendChart
                  months={analytics.monthlyTrend.map((m) => m.month)}
                  reported={analytics.monthlyTrend.map((m) => m.count)}
                  resolved={analytics.monthlyTrend.map((m) => m.resolvedCount)}
                />
              ) : (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  No trend data for range.
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
                Severity Distribution
              </h3>
              <HorizontalComparisonChart
                labels={analytics.bySeverity.map((s) => s.severity)}
                primaryData={analytics.bySeverity.map((s) => s.count)}
                primaryLabel="Incidents"
                primaryColor="#0F172A"
                ariaLabel="Severity Distribution Chart"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display font-semibold text-base text-slate-900 mb-3">
                Officer Response Workload
              </h3>
              <HorizontalComparisonChart
                labels={analytics.officerWorkload.map((o) => o.officerName)}
                primaryData={analytics.officerWorkload.map((o) => o.activeCount)}
                secondaryData={analytics.officerWorkload.map((o) => o.resolvedCount)}
                primaryLabel="Active Cases"
                secondaryLabel="Resolved Cases"
                primaryColor="#EA580C"
                secondaryColor="#16A34A"
                ariaLabel="Officer Workload Chart"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
