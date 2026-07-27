import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  ClipboardCheck,
  BarChart3,
  ChevronDown,
  GraduationCap,
} from 'lucide-react';
import type { CurrentUser } from './types';
import * as api from './api-client';
import AttendanceMarkingPage from './components/AttendanceMarkingPage';
import ReportsAnalyticsPage from './components/ReportsAnalyticsPage';

// Navigation Component
function Navigation({
  currentUser,
  onUserChange,
}: {
  currentUser: CurrentUser | null;
  onUserChange: (user: CurrentUser) => void;
}) {
  const location = useLocation();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [users, setUsers] = useState<CurrentUser[]>([]);

  useEffect(() => {
    async function loadUsers() {
      try {
        const userList = await api.listUsers();
        setUsers(userList);
      } catch (err) {
        console.error('Failed to load users:', err);
      }
    }
    loadUsers();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Administrator';
      case 'faculty':
        return 'Faculty';
      case 'dept_head':
        return 'Department Head';
      default:
        return role;
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <GraduationCap size={28} />
          <h1>Daily Attendance System</h1>
        </div>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/"
          className={`nav-item ${isActive('/') ? 'active' : ''}`}
        >
          <ClipboardCheck size={20} />
          <span>Mark Attendance</span>
        </Link>
        <Link
          to="/reports"
          className={`nav-item ${isActive('/reports') ? 'active' : ''}`}
        >
          <BarChart3 size={20} />
          <span>Reports & Analytics</span>
        </Link>
      </nav>

      <div className="sidebar-footer">
        <div
          className="user-switcher"
          style={{ position: 'relative' }}
        >
          <button
            className="user-info"
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              width: '100%',
              textAlign: 'left',
            }}
          >
            <div className="user-avatar">
              {currentUser?.first_name?.[0]}
              {currentUser?.last_name?.[0]}
            </div>
            <div className="user-details">
              <div className="user-name">
                {currentUser?.first_name} {currentUser?.last_name}
              </div>
              <div className="user-role">{getRoleLabel(currentUser?.role || '')}</div>
            </div>
            <ChevronDown size={16} style={{ color: 'rgba(255,255,255,0.6)' }} />
          </button>

          {showUserDropdown && (
            <div
              className="user-switcher-dropdown"
              style={{
                position: 'absolute',
                bottom: '100%',
                left: 0,
                right: 0,
                marginBottom: 'var(--spacing-2)',
              }}
            >
              <div
                style={{
                  padding: 'var(--spacing-2) var(--spacing-3)',
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--color-gray-500)',
                  fontWeight: 'var(--font-weight-medium)',
                  borderBottom: '1px solid var(--color-gray-100)',
                }}
              >
                Switch User (Demo)
              </div>
              {users.map((user) => (
                <button
                  key={user.user_id}
                  className={`user-switcher-item ${
                    user.user_id === currentUser?.user_id ? 'active' : ''
                  }`}
                  onClick={() => {
                    onUserChange(user);
                    setShowUserDropdown(false);
                  }}
                >
                  <span className="user-switcher-name">
                    {user.first_name} {user.last_name}
                  </span>
                  <span className="user-switcher-role">{getRoleLabel(user.role)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// Header Component
function Header({ title }: { title: string }) {
  return (
    <header className="header">
      <h1 className="header-title">{title}</h1>
    </header>
  );
}

// Main Layout
function Layout({
  currentUser,
  onUserChange,
}: {
  currentUser: CurrentUser | null;
  onUserChange: (user: CurrentUser) => void;
}) {
  const location = useLocation();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Mark Attendance';
      case '/reports':
        return 'Reports & Analytics';
      default:
        return 'Daily Attendance System';
    }
  };

  return (
    <div className="app-layout">
      <Navigation currentUser={currentUser} onUserChange={onUserChange} />
      <main className="main-content">
        <Header title={getPageTitle()} />
        <Routes>
          <Route path="/" element={<AttendanceMarkingPage currentUser={currentUser} />} />
          <Route
            path="/reports"
            element={<ReportsAnalyticsPage currentUser={currentUser} />}
          />
        </Routes>
      </main>
    </div>
  );
}

// App Component
export default function App() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCurrentUser() {
      try {
        const user = await api.getCurrentUser();
        setCurrentUser(user);
      } catch (err) {
        console.error('Failed to load current user:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCurrentUser();
  }, []);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-gray-50)',
        }}
      >
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Layout currentUser={currentUser} onUserChange={setCurrentUser} />
    </BrowserRouter>
  );
}
