import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { User, Notification as NotificationType } from './types';
import { getNotifications, markNotificationRead } from './api-client';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ApplyLeavePage } from './pages/ApplyLeavePage';
import { MyLeavesPage } from './pages/MyLeavesPage';
import { TeamCalendarPage } from './pages/TeamCalendarPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { LeavePoliciesPage } from './pages/LeavePoliciesPage';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/apply-leave': 'Apply for Leave',
  '/my-leaves': 'My Leaves',
  '/team-calendar': 'Team Calendar',
  '/approvals': 'Approvals',
  '/leave-policies': 'Leave Policies',
  '/help': 'Help & Support',
};

function App() {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token');
  });
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const isAuthenticated = user !== null && token !== null;

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const data = await getNotifications(user.id);
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const handleLogin = (loggedInUser: User, authToken: string) => {
    setUser(loggedInUser);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(loggedInUser));
    localStorage.setItem('token', authToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setNotifications([]);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const handleMarkNotificationRead = async (notificationId: string) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const pageTitle = pageTitles[location.pathname] || 'Leave Management';

  return (
    <div className="app-layout">
      <Sidebar
        userRole={user.role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />
      <div className="app-main">
        <Topbar
          user={user}
          title={pageTitle}
          notifications={notifications}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onMarkNotificationRead={handleMarkNotificationRead}
          onLogout={handleLogout}
        />
        <main className="app-content">
          <Routes>
            <Route
              path="/dashboard"
              element={<DashboardPage user={user} />}
            />
            <Route
              path="/apply-leave"
              element={<ApplyLeavePage user={user} />}
            />
            <Route
              path="/my-leaves"
              element={<MyLeavesPage user={user} />}
            />
            <Route
              path="/team-calendar"
              element={<TeamCalendarPage />}
            />
            <Route
              path="/approvals"
              element={
                user.role === 'employee' ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <ApprovalsPage user={user} />
                )
              }
            />
            <Route
              path="/leave-policies"
              element={
                user.role !== 'hr_admin' ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <LeavePoliciesPage />
                )
              }
            />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function HelpPage() {
  return (
    <div className="card">
      <div className="card-body">
        <h2>Help & Support</h2>
        <p className="mt-4 text-secondary">
          For assistance with the Leave Management System, please contact your HR
          department or IT support team.
        </p>
        <p className="mt-4 text-secondary">
          Email: support@company.com
        </p>
      </div>
    </div>
  );
}

export default App;
