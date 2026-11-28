import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, ImagePlus, ShieldAlert } from 'lucide-react';
import { ApiError, api } from '../api/client';
import { validateEmergencyInput } from '../shared/safetyLogic';
import {
  EMERGENCY_CATEGORIES,
  SEVERITIES,
  type Emergency,
  type UserProfile,
} from '../shared/types';

interface ReportEmergencyPageProps {
  user: UserProfile;
  onCreated: (emergency: Emergency) => void;
  onRefreshNotifications: () => void;
}

export function ReportEmergencyPage({
  user,
  onCreated,
  onRefreshNotifications,
}: ReportEmergencyPageProps) {
  const [category, setCategory] = useState<string>(EMERGENCY_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [campusLocation, setCampusLocation] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [floorNumber, setFloorNumber] = useState('');
  const [reporterName, setReporterName] = useState(user.fullName);
  const [reporterIdCode, setReporterIdCode] = useState(user.academicId || '');
  const [reporterContact, setReporterContact] = useState(user.phone || user.email);
  const [severity, setSeverity] = useState<string>('High');
  const [attachmentData, setAttachmentData] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdRecord, setCreatedRecord] = useState<Emergency | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setAttachmentData(null);
      setAttachmentName('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFieldErrors((prev) => ({
        ...prev,
        attachmentData: 'Please choose an image file (PNG, JPEG, WEBP).',
      }));
      return;
    }
    if (file.size > 1_500_000) {
      setFieldErrors((prev) => ({
        ...prev,
        attachmentData: 'Image attachment must be smaller than 1.5 MB.',
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentData(reader.result);
        setAttachmentName(file.name);
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.attachmentData;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const payload = {
      category,
      title,
      description,
      campusLocation,
      buildingName,
      floorNumber,
      reporterName,
      reporterIdCode,
      reporterContact,
      severity,
      attachmentData,
    };

    const validation = validateEmergencyInput(payload);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError('Please fix the highlighted validation errors before submitting.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await api.createEmergency(payload);
      setCreatedRecord(res.emergency);
      onRefreshNotifications();
      setTitle('');
      setDescription('');
      setCampusLocation('');
      setBuildingName('');
      setFloorNumber('');
      setAttachmentData(null);
      setAttachmentName('');
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setSubmitError(err instanceof ApiError ? err.message : 'Unable to submit emergency report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Report Campus Emergency
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Alerts are logged in the database and dispatched asynchronously to the Campus Safety
            Command team.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
          Emergency ID: Auto-Generated
        </div>
      </div>

      {createdRecord && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-emerald-900">
                Emergency Report Submitted — {createdRecord.emergencyCode}
              </div>
              <p className="text-xs text-emerald-800 mt-0.5">
                Saved to database and queued for asynchronous safety team notification.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCreated(createdRecord)}
            className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            View Case Details
          </button>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        {/* Incident Classification */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="em-category" className="block text-sm font-medium text-slate-700 mb-1">
              Emergency Category *
            </label>
            <select
              id="em-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {EMERGENCY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>
            )}
          </div>

          <div>
            <label htmlFor="em-severity" className="block text-sm font-medium text-slate-700 mb-1">
              Severity Level *
            </label>
            <select
              id="em-severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
            {fieldErrors.severity && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.severity}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="em-title" className="block text-sm font-medium text-slate-700 mb-1">
            Emergency Title *
          </label>
          <input
            id="em-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief clear summary (e.g. Electrical panel sparking on 2nd floor)"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
        </div>

        <div>
          <label htmlFor="em-desc" className="block text-sm font-medium text-slate-700 mb-1">
            Detailed Description *
          </label>
          <textarea
            id="em-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, immediate hazards, number of people affected, and any action already taken..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
          )}
        </div>

        {/* Location Details */}
        <div className="pt-4 border-t border-slate-200">
          <h3 className="font-display font-semibold text-sm text-slate-900 mb-3">
            Location Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="em-loc" className="block text-sm font-medium text-slate-700 mb-1">
                Campus Zone / Location *
              </label>
              <input
                id="em-loc"
                type="text"
                value={campusLocation}
                onChange={(e) => setCampusLocation(e.target.value)}
                placeholder="e.g. North Academic Wing"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.campusLocation && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.campusLocation}</p>
              )}
            </div>

            <div>
              <label htmlFor="em-bldg" className="block text-sm font-medium text-slate-700 mb-1">
                Building Name *
              </label>
              <input
                id="em-bldg"
                type="text"
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Science Block B"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.buildingName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.buildingName}</p>
              )}
            </div>

            <div>
              <label htmlFor="em-floor" className="block text-sm font-medium text-slate-700 mb-1">
                Floor / Room *
              </label>
              <input
                id="em-floor"
                type="text"
                value={floorNumber}
                onChange={(e) => setFloorNumber(e.target.value)}
                placeholder="e.g. 2nd Floor, Lab 203"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.floorNumber && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.floorNumber}</p>
              )}
            </div>
          </div>
        </div>

        {/* Reporter Information */}
        <div className="pt-4 border-t border-slate-200">
          <h3 className="font-display font-semibold text-sm text-slate-900 mb-3">
            Reporter Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="em-rname" className="block text-sm font-medium text-slate-700 mb-1">
                Reporter Name *
              </label>
              <input
                id="em-rname"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.reporterName && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.reporterName}</p>
              )}
            </div>

            <div>
              <label htmlFor="em-rid" className="block text-sm font-medium text-slate-700 mb-1">
                Reporter ID *
              </label>
              <input
                id="em-rid"
                type="text"
                value={reporterIdCode}
                onChange={(e) => setReporterIdCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.reporterIdCode && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.reporterIdCode}</p>
              )}
            </div>

            <div>
              <label htmlFor="em-rcontact" className="block text-sm font-medium text-slate-700 mb-1">
                Reporter Contact *
              </label>
              <input
                id="em-rcontact"
                type="text"
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {fieldErrors.reporterContact && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.reporterContact}</p>
              )}
            </div>
          </div>
        </div>

        {/* Optional Image Attachment */}
        <div className="pt-4 border-t border-slate-200">
          <label htmlFor="em-photo" className="block text-sm font-medium text-slate-700 mb-2">
            Optional Photo Attachment
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <label
              htmlFor="em-photo"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
            >
              <ImagePlus className="h-4 w-4" />
              <span>{attachmentName ? 'Replace Photo' : 'Attach Scene Photo'}</span>
            </label>
            <input
              id="em-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
            />
            {attachmentName && <span className="text-xs text-slate-600">{attachmentName}</span>}
            {attachmentData && (
              <button
                type="button"
                onClick={() => {
                  setAttachmentData(null);
                  setAttachmentName('');
                }}
                className="text-xs text-red-600 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          {fieldErrors.attachmentData && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.attachmentData}</p>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {submitting ? 'Submitting Emergency...' : 'Submit Emergency Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
