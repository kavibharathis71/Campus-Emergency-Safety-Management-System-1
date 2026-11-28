import { useState, type FormEvent } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { ApiError, api } from '../api/client';
import type { UserProfile } from '../shared/types';

interface RegisterPageProps {
  onRegisterSuccess: (token: string, user: UserProfile) => void;
  onSwitchToLogin: () => void;
}

export function RegisterPage({ onRegisterSuccess, onSwitchToLogin }: RegisterPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountCategory, setAccountCategory] = useState<'Student' | 'Staff' | 'Security Officer'>(
    'Student',
  );
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [academicId, setAcademicId] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('2nd Year');
  const [designation, setDesignation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const role = accountCategory === 'Security Officer' ? 'SECURITY_OFFICER' : 'STUDENT';
      const res = await api.register({
        fullName,
        email,
        password,
        role,
        personType: accountCategory,
        phone,
        department,
        academicId,
        yearOfStudy: accountCategory === 'Student' ? yearOfStudy : '',
        designation:
          accountCategory === 'Student'
            ? 'Undergraduate Student'
            : designation || accountCategory,
      });
      onRegisterSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-slate-900 flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Register Campus Account
              </h1>
              <p className="text-xs text-slate-500">
                Create an authorized student, staff, or security officer profile
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToLogin}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Kavibharathi R"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-type" className="block text-sm font-medium text-slate-700 mb-1">
                Account Role
              </label>
              <select
                id="reg-type"
                value={accountCategory}
                onChange={(e) =>
                  setAccountCategory(e.target.value as 'Student' | 'Staff' | 'Security Officer')
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="Student">Student</option>
                <option value="Staff">Staff Member</option>
                <option value="Security Officer">Security Officer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1">
                Campus Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-dept" className="block text-sm font-medium text-slate-700 mb-1">
                Department
              </label>
              <input
                id="reg-dept"
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Information Technology"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="reg-id" className="block text-sm font-medium text-slate-700 mb-1">
                University ID / Roll No.
              </label>
              <input
                id="reg-id"
                type="text"
                required
                value={academicId}
                onChange={(e) => setAcademicId(e.target.value)}
                placeholder="BTIT2401"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {accountCategory === 'Student' ? (
              <div>
                <label htmlFor="reg-year" className="block text-sm font-medium text-slate-700 mb-1">
                  Year of Study
                </label>
                <select
                  id="reg-year"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="reg-desig" className="block text-sm font-medium text-slate-700 mb-1">
                  Designation
                </label>
                <input
                  id="reg-desig"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Lab Supervisor / Patrol Officer"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            )}

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
