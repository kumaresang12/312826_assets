import { useState } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import {
  Ticket,
  LayoutDashboard,
  FileText,
  FolderOpen,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  Plus,
  Bell,
} from 'lucide-react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import NewRequestForm from './components/NewRequestForm';
import AllRequests from './components/AllRequests';
import RequestDetail from './components/RequestDetail';
import MyRequests from './components/MyRequests';
import Reports from './components/Reports';
import Settings from './components/Settings';
import type { User, AuthState } from './types';

const AUTH_KEY = 'srt_auth';

function App() {
  const [auth, setAuth] = useState<AuthState>(() => {
    const stored = localStorage.getItem(AUTH_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return { ...parsed, isAuthenticated: true };
      } catch {
        return { user: null, token: null, isAuthenticated: false };
      }
    }
    return { user: null, token: null, isAuthenticated: false };
  });

  const handleLogin = (user: User, token: string) => {
    const newAuth = { user, token, isAuthenticated: true };
    setAuth(newAuth);
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user, token }));
  };

  const handleLogout = () => {
    setAuth({ user: null, token: null, isAuthenticated: false });
    localStorage.removeItem(AUTH_KEY);
  };

  if (!auth.isAuthenticated || !auth.user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-layout">
      <Sidebar user={auth.user} onLogout={handleLogout} />
      <main className="main-content">
        <Header />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard user={auth.user} />} />
            <Route path="/dashboard" element={<Dashboard user={auth.user} />} />
            <Route path="/requests" element={<AllRequests user={auth.user} />} />
            <Route path="/requests/new" element={<NewRequestForm user={auth.user} />} />
            <Route path="/requests/:id" element={<RequestDetail user={auth.user} />} />
            <Route path="/my-requests" element={<MyRequests user={auth.user} />} />
            {auth.user.role === 'admin' && (
              <>
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings user={auth.user} />} />
              </>
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

interface SidebarProps {
  user: User;
  onLogout: () => void;
}

function Sidebar({ user, onLogout }: SidebarProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>
          <Ticket size={24} />
          Service Request Tracker
        </h1>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Main</div>
          <Link to="/" className={`nav-item ${isActive('/') ? 'active' : ''}`}>
            <LayoutDashboard size={20} className="nav-item-icon" />
            Dashboard
          </Link>
          <Link
            to="/requests/new"
            className={`nav-item ${isActive('/requests/new') ? 'active' : ''}`}
          >
            <Plus size={20} className="nav-item-icon" />
            New Request
          </Link>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Requests</div>
          {(user.role === 'agent' || user.role === 'admin') && (
            <Link
              to="/requests"
              className={`nav-item ${location.pathname === '/requests' ? 'active' : ''}`}
            >
              <FolderOpen size={20} className="nav-item-icon" />
              All Requests
            </Link>
          )}
          <Link
            to="/my-requests"
            className={`nav-item ${isActive('/my-requests') ? 'active' : ''}`}
          >
            <FileText size={20} className="nav-item-icon" />
            My Requests
          </Link>
        </div>

        {user.role === 'admin' && (
          <div className="nav-section">
            <div className="nav-section-title">Admin</div>
            <Link
              to="/reports"
              className={`nav-item ${isActive('/reports') ? 'active' : ''}`}
            >
              <BarChart3 size={20} className="nav-item-icon" />
              Reports
            </Link>
            <Link
              to="/settings"
              className={`nav-item ${isActive('/settings') ? 'active' : ''}`}
            >
              <SettingsIcon size={20} className="nav-item-icon" />
              Settings
            </Link>
          </div>
        )}
      </nav>

      <div className="sidebar-user">
        <div className="user-info">
          <div className="user-avatar">
            {user.first_name[0]}
            {user.last_name[0]}
          </div>
          <div className="user-details">
            <div className="user-name">
              {user.first_name} {user.last_name}
            </div>
            <div className="user-role">{user.role}</div>
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={onLogout}
            title="Logout"
            style={{ marginLeft: 'auto' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function Header() {
  const location = useLocation();

  const getPageTitle = () => {
    if (location.pathname === '/' || location.pathname === '/dashboard') return 'Dashboard';
    if (location.pathname === '/requests/new') return 'New Request';
    if (location.pathname.startsWith('/requests/')) return 'Request Details';
    if (location.pathname === '/requests') return 'All Requests';
    if (location.pathname === '/my-requests') return 'My Requests';
    if (location.pathname === '/reports') return 'Reports';
    if (location.pathname === '/settings') return 'Settings';
    return 'Service Request Tracker';
  };

  return (
    <header className="header">
      <h2 className="header-title">{getPageTitle()}</h2>
      <div className="header-actions">
        <button className="btn btn-ghost btn-icon" title="Notifications">
          <Bell size={20} />
        </button>
        <Link to="/requests/new" className="btn btn-primary">
          <Plus size={16} />
          New Request
        </Link>
      </div>
    </header>
  );
}

export default App;
