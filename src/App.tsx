import { useCallback, useEffect, useState } from 'react';
import { api, setAuthToken } from './api/client';
import { Layout, type PageKey } from './components/Layout';
import { ActivityLogsPage } from './pages/ActivityLogsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyDetailsPage } from './pages/EmergencyDetailsPage';
import { EmergencyManagementPage } from './pages/EmergencyManagementPage';
import { LoginPage } from './pages/LoginPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportEmergencyPage } from './pages/ReportEmergencyPage';
import { SecurityTeamPage } from './pages/SecurityTeamPage';
import type { Emergency, UserProfile } from './shared/types';

export default function App() {
  const [setupRequired, setSetupRequired] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<UserProfile | null>(null);

  const [activePage, setActivePage] = useState<PageKey>('dashboard');
  const [selectedEmergencyId, setSelectedEmergencyId] = useState<number | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    api
      .getSetupStatus()
      .then((res) => setSetupRequired(res.setupRequired))
      .catch(() => setSetupRequired(false))
      .finally(() => setBootLoading(false));
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getNotifications();
      setUnreadNotifications(res.unreadCount);
    } catch {
      // Ignore transient polling failure
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refreshUnreadCount();
    const timer = window.setInterval(refreshUnreadCount, 12000);
    return () => window.clearInterval(timer);
  }, [user, refreshUnreadCount]);

  const handleLoginSuccess = (token: string, loggedUser: UserProfile) => {
    setAuthToken(token);
    setUser(loggedUser);
    setActivePage('dashboard');
    setSelectedEmergencyId(null);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setUnreadNotifications(0);
    setSelectedEmergencyId(null);
    setActivePage('dashboard');
    setAuthView('login');
  };

  const openEmergencyDetails = (id: number) => {
    setSelectedEmergencyId(id);
    setActivePage('emergency-details');
  };

  const handleEmergencyCreated = (emergency: Emergency) => {
    setSelectedEmergencyId(emergency.id);
    setActivePage('emergency-details');
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-sm text-slate-600">Loading Campus Safety Portal...</div>
      </div>
    );
  }

  if (!user) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onRegisterSuccess={handleLoginSuccess}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }

    return (
      <LoginPage
        setupRequired={setupRequired}
        onSetupComplete={() => setSetupRequired(false)}
        onLoginSuccess={handleLoginSuccess}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  return (
    <Layout
      user={user}
      activePage={activePage}
      unreadNotifications={unreadNotifications}
      onNavigate={(page) => setActivePage(page)}
      onLogout={handleLogout}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          user={user}
          onNavigate={setActivePage}
          onSelectEmergency={openEmergencyDetails}
          onRefreshNotifications={refreshUnreadCount}
        />
      )}

      {activePage === 'report' && (
        <ReportEmergencyPage
          user={user}
          onCreated={handleEmergencyCreated}
          onRefreshNotifications={refreshUnreadCount}
        />
      )}

      {activePage === 'emergencies' && (
        <EmergencyManagementPage
          user={user}
          onSelectEmergency={openEmergencyDetails}
          onRefreshNotifications={refreshUnreadCount}
        />
      )}

      {activePage === 'emergency-details' && selectedEmergencyId !== null && (
        <EmergencyDetailsPage
          emergencyId={selectedEmergencyId}
          user={user}
          onBack={() =>
            setActivePage(user.role === 'STUDENT' ? 'my-reports' : 'emergencies')
          }
          onRefreshNotifications={refreshUnreadCount}
        />
      )}

      {activePage === 'my-reports' && (
        <MyReportsPage
          onReportNew={() => setActivePage('report')}
          onSelectEmergency={openEmergencyDetails}
        />
      )}

      {activePage === 'security-team' && <SecurityTeamPage user={user} />}

      {activePage === 'announcements' && <AnnouncementsPage user={user} />}

      {activePage === 'analytics' && <AnalyticsPage />}

      {activePage === 'activity-logs' && <ActivityLogsPage />}

      {activePage === 'notifications' && (
        <NotificationsPage
          onSelectEmergency={openEmergencyDetails}
          onUnreadCountChange={setUnreadNotifications}
        />
      )}

      {activePage === 'settings' && (
        <ProfileSettingsPage user={user} onProfileUpdated={(updated) => setUser(updated)} />
      )}
    </Layout>
  );
}
