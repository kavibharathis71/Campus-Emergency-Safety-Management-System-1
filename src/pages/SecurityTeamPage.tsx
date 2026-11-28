import { useEffect, useState, type FormEvent } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { ApiError, api } from '../api/client';
import type { SecurityOfficer, UserProfile } from '../shared/types';

interface SecurityTeamPageProps {
  user: UserProfile;
}

export function SecurityTeamPage({ user }: SecurityTeamPageProps) {
  const [officers, setOfficers] = useState<SecurityOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('');
  const [shift, setShift] = useState('Day Shift (06:00 - 14:00)');
  const [assignedZone, setAssignedZone] = useState('Central Quad & Library');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOfficers = async () => {
    setLoading(true);
    try {
      const res = await api.getOfficers();
      setOfficers(res.officers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load security officers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers();
  }, []);

  const handleAddOfficer = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.createOfficer({
        fullName,
        email,
        phone,
        badgeNumber,
        shift,
        assignedZone,
        availabilityStatus: 'Available',
        password,
      });
      setOfficers(res.officers);
      setShowAddModal(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setBadgeNumber('');
      setPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add security officer.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvailabilityChange = async (
    officerId: number,
    availabilityStatus: 'Available' | 'On Duty' | 'Off Shift',
  ) => {
    try {
      const res = await api.updateOfficerStatus(officerId, { availabilityStatus });
      setOfficers(res.officers);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update availability.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Campus Security Team
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Patrol units, active case assignments, shift schedules, and availability.
          </p>
        </div>

        {user.role === 'ADMIN' && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Security Officer</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading security team...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {officers.map((off) => {
            const canEditStatus = user.role === 'ADMIN' || off.userId === user.id;
            return (
              <div
                key={off.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-800 shrink-0">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-display font-semibold text-base text-slate-900">
                          {off.fullName}
                        </h3>
                        <div className="text-xs text-slate-500 font-mono">
                          {off.badgeNumber} · {off.phone}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div>
                      <span className="font-medium text-slate-800">Zone:</span> {off.assignedZone}
                    </div>
                    <div>
                      <span className="font-medium text-slate-800">Shift:</span> {off.shift}
                    </div>
                    <div>
                      <span className="font-medium text-slate-800">Email:</span> {off.email}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-slate-500">Active: </span>
                      <span className="font-mono font-semibold text-orange-600 tabular-nums">
                        {off.activeCases}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Resolved: </span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {off.resolvedCases}
                      </span>
                    </div>
                  </div>

                  {canEditStatus ? (
                    <select
                      aria-label={`Availability for ${off.fullName}`}
                      value={off.availabilityStatus}
                      onChange={(e) =>
                        handleAvailabilityChange(
                          off.id,
                          e.target.value as 'Available' | 'On Duty' | 'Off Shift',
                        )
                      }
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs bg-white"
                    >
                      <option value="Available">Available</option>
                      <option value="On Duty">On Duty</option>
                      <option value="Off Shift">Off Shift</option>
                    </select>
                  ) : (
                    <span className="text-xs font-medium text-slate-700">
                      {off.availabilityStatus}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Security Officer Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Security Officer"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAddOfficer}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-slate-900">
              Add New Security Officer
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="off-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  id="off-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="off-badge" className="block text-xs font-medium text-slate-700 mb-1">
                  Badge Number *
                </label>
                <input
                  id="off-badge"
                  type="text"
                  required
                  value={badgeNumber}
                  onChange={(e) => setBadgeNumber(e.target.value)}
                  placeholder="SEC-106"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="off-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Campus Email *
                </label>
                <input
                  id="off-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="off-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Phone *
                </label>
                <input
                  id="off-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="off-shift" className="block text-xs font-medium text-slate-700 mb-1">
                  Shift *
                </label>
                <input
                  id="off-shift"
                  type="text"
                  required
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="off-zone" className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Zone *
                </label>
                <input
                  id="off-zone"
                  type="text"
                  required
                  value={assignedZone}
                  onChange={(e) => setAssignedZone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="off-pass" className="block text-xs font-medium text-slate-700 mb-1">
                Initial Login Password *
              </label>
              <input
                id="off-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {saving ? 'Adding...' : 'Save Officer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
