import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Shield, UserCheck } from 'lucide-react';
import { ApiError, api } from '../api/client';
import type { UserProfile } from '../shared/types';

interface LoginPageProps {
  setupRequired: boolean;
  onSetupComplete: () => void;
  onLoginSuccess: (token: string, user: UserProfile) => void;
  onSwitchToRegister: () => void;
}

export function LoginPage({
  setupRequired,
  onSetupComplete,
  onLoginSuccess,
  onSwitchToRegister,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // First-run admin setup fields
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [applyToDemo, setApplyToDemo] = useState(true);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (setupPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.completeInitialSetup(setupPassword, applyToDemo);
      setNotice(res.message);
      setEmail('admin@campus.edu');
      setPassword(setupPassword);
      onSetupComplete();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete initial setup.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Please enter your campus email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.login(email.trim(), password);
      onLoginSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch shadow-sm">
        {/* Left Visual Column */}
        <div className="relative min-h-[280px] lg:min-h-[600px] bg-slate-900 overflow-hidden">
          <img
            src="/src/assets/images/campus_safety_building_1795849085167.jpg"
            alt="University campus administration building at dusk"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/35" />
          <div className="relative z-10 h-full p-8 flex flex-col justify-between text-white">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="font-display font-bold text-base tracking-tight">
                  Campus Safety Portal
                </div>
                <div className="text-xs text-slate-300">University Security Directorate</div>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-balance">
                Campus Emergency &amp; Safety Management System
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                Coordinated incident reporting, real-time officer dispatch, response timelines, and
                campus-wide safety alerts for students, faculty, and security teams.
              </p>
              <div className="pt-2 border-t border-white/15 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                <span>Emergency Reporting</span>
                <span aria-hidden="true">·</span>
                <span>Security Dispatch</span>
                <span aria-hidden="true">·</span>
                <span>Audit &amp; Analytics</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          {setupRequired ? (
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-amber-800 mb-2">
                <Lock className="h-4 w-4" />
                <span>Initial Environment Configuration</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
                Claim Administrator Access
              </h1>
              <p className="text-sm text-slate-600 mb-6">
                No administrator password is set in environment variables yet. Choose a secure local
                password for <span className="font-mono text-slate-800">admin@campus.edu</span> to
                initialize the portal.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSetupSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="setup-password"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Administrator Password
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    required
                    minLength={6}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyToDemo}
                    onChange={(e) => setApplyToDemo(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    Also initialize seeded sample Student, Staff, and Security Officer accounts with
                    this local password for role testing.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {loading ? 'Configuring...' : 'Save Password & Continue'}
                </button>
              </form>
            </div>
          ) : (
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 mb-1">Sign In</h1>
              <p className="text-sm text-slate-600 mb-6">
                Access your Campus Safety dashboard using your university credentials.
              </p>

              {notice && (
                <div
                  role="status"
                  className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
                >
                  {notice}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Campus Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@campus.edu"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {loading ? 'Signing in...' : 'Sign In to Portal'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-sm">
                <span className="text-slate-600">New student or staff member?</span>
                <button
                  type="button"
                  onClick={onSwitchToRegister}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Create Account
                </button>
              </div>

              <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Seeded Role Accounts (Click Email to Fill)</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setEmail('admin@campus.edu')}
                    className="flex items-center justify-between text-left px-2 py-1 rounded hover:bg-slate-200/70 text-slate-700"
                  >
                    <span>Admin</span>
                    <span className="font-mono text-slate-900">admin@campus.edu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmail('aarav.sharma@campus.edu')}
                    className="flex items-center justify-between text-left px-2 py-1 rounded hover:bg-slate-200/70 text-slate-700"
                  >
                    <span>Student</span>
                    <span className="font-mono text-slate-900">aarav.sharma@campus.edu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmail('officer.vikram@campus.edu')}
                    className="flex items-center justify-between text-left px-2 py-1 rounded hover:bg-slate-200/70 text-slate-700"
                  >
                    <span>Security Officer</span>
                    <span className="font-mono text-slate-900">officer.vikram@campus.edu</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
