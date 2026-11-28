import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api/client';
import type { UserProfile } from '../shared/types';

interface ProfileSettingsPageProps {
  user: UserProfile;
  onProfileUpdated: (user: UserProfile) => void;
}

export function ProfileSettingsPage({ user, onProfileUpdated }: ProfileSettingsPageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [department, setDepartment] = useState(user.department);
  const [yearOfStudy, setYearOfStudy] = useState(user.yearOfStudy);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({ fullName, phone, department, yearOfStudy });
      onProfileUpdated(res.user);
      setProfileMsg('Profile information saved.');
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (newPassword !== confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwErr(err instanceof ApiError ? err.message : 'Unable to change password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Profile &amp; Settings</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage your campus contact details, academic metadata, and account security.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleProfileSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display font-semibold text-base text-slate-900">
              Account Information
            </h3>
            <p className="text-xs text-slate-500">
              {user.email} · {user.personType} · {user.academicId}
            </p>
          </div>
        </div>

        {profileMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
            {profileMsg}
          </div>
        )}
        {profileErr && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {profileErr}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="prof-dept" className="block text-xs font-medium text-slate-700 mb-1">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {user.personType === 'Student' && (
            <div>
              <label htmlFor="prof-year" className="block text-xs font-medium text-slate-700 mb-1">
                Year of Study
              </label>
              <input
                id="prof-year"
                type="text"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handlePasswordSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <h3 className="font-display font-semibold text-base text-slate-900 border-b border-slate-100 pb-3">
          Change Password
        </h3>

        {pwMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
            {pwErr}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pw-curr" className="block text-xs font-medium text-slate-700 mb-1">
              Current Password
            </label>
            <input
              id="pw-curr"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="block text-xs font-medium text-slate-700 mb-1">
              New Password
            </label>
            <input
              id="pw-new"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="block text-xs font-medium text-slate-700 mb-1">
              Confirm New Password
            </label>
            <input
              id="pw-confirm"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingPw}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
