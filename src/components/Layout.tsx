import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  ClipboardList,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../shared/types';

export type PageKey =
  | 'dashboard'
  | 'report'
  | 'emergencies'
  | 'emergency-details'
  | 'my-reports'
  | 'security-team'
  | 'announcements'
  | 'analytics'
  | 'activity-logs'
  | 'notifications'
  | 'settings';

interface NavItem {
  key: PageKey;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Array<'ADMIN' | 'STUDENT' | 'SECURITY_OFFICER'>;
}

const NAV_ITEMS: NavItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN', 'STUDENT', 'SECURITY_OFFICER'],
  },
  {
    key: 'report',
    label: 'Report Emergency',
    icon: FilePlus2,
    roles: ['ADMIN', 'STUDENT', 'SECURITY_OFFICER'],
  },
  {
    key: 'emergencies',
    label: 'Emergency Management',
    icon: AlertTriangle,
    roles: ['ADMIN', 'SECURITY_OFFICER'],
  },
  {
    key: 'my-reports',
    label: 'My Reports',
    icon: ClipboardList,
    roles: ['ADMIN', 'STUDENT', 'SECURITY_OFFICER'],
  },
  {
    key: 'security-team',
    label: 'Security Team',
    icon: Users,
    roles: ['ADMIN', 'SECURITY_OFFICER'],
  },
  {
    key: 'announcements',
    label: 'Campus Announcements',
    icon: Megaphone,
    roles: ['ADMIN', 'STUDENT', 'SECURITY_OFFICER'],
  },
  {
    key: 'analytics',
    label: 'Analytics & Reports',
    icon: BarChart3,
    roles: ['ADMIN', 'SECURITY_OFFICER'],
  },
  {
    key: 'activity-logs',
    label: 'Activity Logs',
    icon: History,
    roles: ['ADMIN'],
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: Settings,
    roles: ['ADMIN', 'STUDENT', 'SECURITY_OFFICER'],
  },
];

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Safety Overview',
  report: 'Report Emergency',
  emergencies: 'Emergency Management',
  'emergency-details': 'Emergency Details',
  'my-reports': 'My Reports',
  'security-team': 'Security Team',
  announcements: 'Campus Announcements',
  analytics: 'Analytics & Reports',
  'activity-logs': 'Activity Logs',
  notifications: 'Notifications',
  settings: 'Profile & Settings',
};

interface LayoutProps {
  user: UserProfile;
  activePage: PageKey;
  unreadNotifications: number;
  onNavigate: (page: PageKey) => void;
  onLogout: () => void;
  children: ReactNode;
}

export function Layout({
  user,
  activePage,
  unreadNotifications,
  onNavigate,
  onLogout,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'SECURITY_OFFICER'
        ? 'Security Officer'
        : user.personType;

  const handleNavClick = (page: PageKey) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Dark Navy University Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm tracking-tight text-white truncate">
                Campus Safety
              </div>
              <div className="text-xs text-slate-400 truncate">Emergency Command</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive =
              activePage === item.key ||
              (activePage === 'emergency-details' && item.key === 'emergencies');
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 mb-1 truncate">{user.fullName}</div>
          <div className="text-xs text-slate-300 font-medium truncate">
            {roleLabel} · {user.academicId}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                Campus Emergency &amp; Safety
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {PAGE_TITLES[activePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>Report Emergency</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label={`Notifications (${unreadNotifications} unread)`}
              className={`relative p-2 rounded-lg border transition-colors ${
                activePage === 'notifications'
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-md bg-red-600 text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-left"
            >
              <span className="text-xs font-medium text-slate-900 truncate max-w-36">
                {user.fullName}
              </span>
              <span className="text-xs text-slate-500">· {roleLabel}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
