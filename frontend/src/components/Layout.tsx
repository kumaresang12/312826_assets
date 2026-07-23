import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardCheck,
  FileBarChart,
  Settings,
  LogOut,
} from 'lucide-react';
import type { User } from '../types';

interface LayoutProps {
  children: ReactNode;
  user: User;
  onLogout: () => void;
}

export function Layout({ children, user, onLogout }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/attendance', icon: ClipboardCheck, label: 'Mark Attendance' },
    { path: '/students', icon: Users, label: 'Students' },
    { path: '/classes', icon: GraduationCap, label: 'Classes' },
    { path: '/reports', icon: FileBarChart, label: 'Reports' },
  ];

  // Filter nav items based on user role
  const filteredNavItems = navItems.filter((item) => {
    // Students and parents can only see dashboard and reports
    if (user.role === 'student' || user.role === 'parent') {
      return ['/', '/reports'].includes(item.path);
    }
    // Teachers can see everything except class management
    if (user.role === 'teacher') {
      return true;
    }
    // Admins can see everything
    return true;
  });

  const getPageTitle = () => {
    const current = navItems.find((item) => item.path === location.pathname);
    return current?.label || 'Dashboard';
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <GraduationCap size={24} />
            </div>
            <span className="sidebar-logo-text">AttendTrack</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Menu</div>
            {filteredNavItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
              >
                <item.icon className="nav-link-icon" />
                {item.label}
              </Link>
            ))}
          </div>

          {user.role === 'admin' && (
            <div className="nav-section">
              <div className="nav-section-title">Administration</div>
              <Link
                to="/settings"
                className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
              >
                <Settings className="nav-link-icon" />
                Settings
              </Link>
            </div>
          )}
        </nav>

        <div style={{ padding: 'var(--space-4)', borderTop: '1px solid var(--color-gray-200)' }}>
          <button
            onClick={onLogout}
            className="nav-link"
            style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
          >
            <LogOut className="nav-link-icon" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="main-header">
          <h1 className="header-title">{getPageTitle()}</h1>
          <div className="header-actions">
            <div className="user-menu">
              <div className="user-avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <span className="user-name">{user.name}</span>
                <span className="user-role">{user.role}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
