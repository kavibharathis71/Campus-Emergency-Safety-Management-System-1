import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import type { EmergencyStatus, Severity } from '../shared/types';

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    Critical: 'bg-red-50 text-red-700 border-red-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Medium: 'bg-amber-50 text-amber-800 border-amber-200',
    Low: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styles[severity]}`}
    >
      {severity === 'Critical' && <AlertOctagon className="h-3.5 w-3.5 shrink-0" />}
      {severity === 'High' && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
      <span>{severity}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: EmergencyStatus }) {
  const styles: Record<EmergencyStatus, string> = {
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    Acknowledged: 'bg-sky-50 text-sky-800 border-sky-200',
    Assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    'In Progress': 'bg-orange-50 text-orange-800 border-orange-200',
    Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styles[status]}`}
    >
      {status === 'Resolved' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : status === 'Assigned' || status === 'In Progress' ? (
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Clock className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{status}</span>
    </span>
  );
}
