import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Circle, MapPin, Phone, Send, User } from 'lucide-react';
import { ApiError, api } from '../api/client';
import { SeverityBadge, StatusBadge, formatDateTime } from '../components/StatusBadge';
import {
  EMERGENCY_STATUSES,
  type Emergency,
  type ResponseNote,
  type SecurityOfficer,
  type TimelineStage,
  type UserProfile,
} from '../shared/types';

interface EmergencyDetailsPageProps {
  emergencyId: number;
  user: UserProfile;
  onBack: () => void;
  onRefreshNotifications: () => void;
}

export function EmergencyDetailsPage({
  emergencyId,
  user,
  onBack,
  onRefreshNotifications,
}: EmergencyDetailsPageProps) {
  const [emergency, setEmergency] = useState<Emergency | null>(null);
  const [notes, setNotes] = useState<ResponseNote[]>([]);
  const [timeline, setTimeline] = useState<TimelineStage[]>([]);
  const [officers, setOfficers] = useState<SecurityOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedOfficerId, setSelectedOfficerId] = useState<number>(0);
  const [statusChoice, setStatusChoice] = useState<string>('In Progress');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getEmergencyDetails(emergencyId);
      setEmergency(res.emergency);
      setNotes(res.notes);
      setTimeline(res.timeline);
      setStatusChoice(res.emergency.status);

      if (user.role === 'ADMIN') {
        const offRes = await api.getOfficers();
        setOfficers(offRes.officers);
        setSelectedOfficerId(res.emergency.assignedOfficerId ?? offRes.officers[0]?.id ?? 0);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load emergency details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [emergencyId]);

  const handleAssignOfficer = async () => {
    if (!selectedOfficerId) return;
    setSaving(true);
    try {
      await api.assignOfficer(emergencyId, selectedOfficerId);
      await loadDetails();
      onRefreshNotifications();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to assign officer.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async () => {
    setSaving(true);
    try {
      await api.updateEmergencyStatus(emergencyId, statusChoice);
      await loadDetails();
      onRefreshNotifications();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update status.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (noteInput.trim().length < 3) return;
    setSaving(true);
    try {
      await api.addResponseNote(emergencyId, noteInput.trim());
      setNoteInput('');
      await loadDetails();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add response note.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading case record...</div>;
  }

  if (error || !emergency) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Emergency record could not be loaded.'}
        </div>
      </div>
    );
  }

  const canManage =
    user.role === 'ADMIN' ||
    (user.role === 'SECURITY_OFFICER' && emergency.assignedOfficerId !== null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to List</span>
        </button>

        <div className="flex items-center gap-2">
          <SeverityBadge severity={emergency.severity} />
          <StatusBadge status={emergency.status} />
        </div>
      </div>

      {/* Main Details Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="font-mono text-xs text-slate-500">
              {emergency.emergencyCode} · {emergency.category}
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {emergency.title}
            </h2>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Reported: {formatDateTime(emergency.createdAt)}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {emergency.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-sm">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Campus Location</div>
              <div className="font-medium text-slate-900">{emergency.buildingName}</div>
              <div className="text-xs text-slate-600">
                {emergency.campusLocation} · {emergency.floorNumber}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <User className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Reporter</div>
              <div className="font-medium text-slate-900">{emergency.reporterName}</div>
              <div className="text-xs text-slate-600 font-mono">{emergency.reporterIdCode}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Phone className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">Contact &amp; Assigned Officer</div>
              <div className="font-medium text-slate-900">{emergency.reporterContact}</div>
              <div className="text-xs text-slate-600">
                {emergency.assignedOfficerName
                  ? `${emergency.assignedOfficerName} (${emergency.assignedOfficerBadge})`
                  : 'Not yet assigned'}
              </div>
            </div>
          </div>
        </div>

        {emergency.attachmentData && (
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700 mb-2">Scene Attachment</div>
            <img
              src={emergency.attachmentData}
              alt="Reported emergency scene"
              className="max-h-72 rounded-lg border border-slate-200 object-contain"
            />
          </div>
        )}
      </div>

      {/* 5-Stage Response Timeline */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-display font-semibold text-base text-slate-900">
            Emergency Response Timeline
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {timeline.map((stage) => (
            <div
              key={stage.key}
              className={`p-4 ${stage.completed ? 'bg-emerald-50/40' : 'bg-white'}`}
            >
              <div className="flex items-center gap-2 mb-1">
                {stage.completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <span className="text-xs font-semibold text-slate-900">{stage.label}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{stage.detail}</p>
              <div className="text-[11px] text-slate-500 mt-2 tabular-nums">
                {stage.timestamp ? formatDateTime(stage.timestamp) : 'Pending'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions & Response Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canManage && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 min-w-0">
            <h3 className="font-display font-semibold text-base text-slate-900">
              Dispatch &amp; Status Controls
            </h3>

            {user.role === 'ADMIN' && (
              <div className="space-y-2">
                <label
                  htmlFor="detail-assign"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Assign Security Officer
                </label>
                <div className="flex items-center gap-2 min-w-0">
                  <select
                    id="detail-assign"
                    value={selectedOfficerId}
                    onChange={(e) => setSelectedOfficerId(Number(e.target.value))}
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white truncate"
                  >
                    {officers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.fullName} ({o.badgeNumber}) · {o.assignedZone}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleAssignOfficer}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Assign
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="detail-status" className="block text-xs font-semibold text-slate-700">
                Update Emergency Status
              </label>
              <div className="flex items-center gap-2 min-w-0">
                <select
                  id="detail-status"
                  value={statusChoice}
                  onChange={(e) => setStatusChoice(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {EMERGENCY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleUpdateStatus}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 whitespace-nowrap shrink-0"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        )}

        <div
          className={`bg-white border border-slate-200 rounded-xl p-6 space-y-4 ${
            canManage ? '' : 'lg:col-span-2'
          }`}
        >
          <h3 className="font-display font-semibold text-base text-slate-900">Response Notes</h3>

          {notes.length === 0 ? (
            <p className="text-xs text-slate-500">No response notes logged yet.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {notes.map((n) => (
                <div key={n.id} className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{n.authorName}</span>
                    <span className="text-slate-500 tabular-nums">
                      {n.statusAtTime} · {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 mt-1">{n.noteText}</p>
                </div>
              ))}
            </div>
          )}

          {canManage && (
            <form onSubmit={handleAddNote} className="flex gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                aria-label="Add response note"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Write a response or field note..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="submit"
                disabled={saving || noteInput.trim().length < 3}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Add Note</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
