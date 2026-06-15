import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const navItems = [
    { section: 'Overview', items: [{ path: '/dashboard', icon: '📊', label: 'Dashboard' }] },
    { section: 'Academic', items: [
      { path: '/students', icon: '👨‍🎓', label: 'Students' },
      { path: '/departments', icon: '🏛️', label: 'Departments' },
      { path: '/programs', icon: '📚', label: 'Programs' },
      { path: '/courses', icon: '📖', label: 'Courses' },
      { path: '/terms', icon: '📅', label: 'Terms' },
      { path: '/course-sections', icon: '📋', label: 'Sections' },
    ]},
    { section: 'Registration', items: [
      { path: '/enrollments', icon: '📝', label: 'Enrollments' },
      { path: '/registrations', icon: '✍️', label: 'Registrations' },
      { path: '/shopping-cart', icon: '🛒', label: 'Shopping Cart' },
      { path: '/holds', icon: '⚠️', label: 'Holds' },
    ]},
    { section: 'Attendance', items: [
      { path: '/attendance-sessions', icon: '📆', label: 'Sessions' },
      { path: '/attendance-records', icon: '✅', label: 'Records' },
    ]},
    { section: 'Administration', items: [
      { path: '/instructors', icon: '👨‍🏫', label: 'Instructors' },
      { path: '/users', icon: '👤', label: 'Users' },
      { path: '/audit-logs', icon: '📜', label: 'Audit Logs' },
    ]},
    { section: 'Reports', items: [
      { path: '/reports/attendance-summary', icon: '📈', label: 'Attendance' },
      { path: '/reports/enrollment-summary', icon: '📊', label: 'Enrollment' },
      { path: '/reports/registration-summary', icon: '📉', label: 'Registration' },
    ]},
    { section: 'Integration', items: [
      { path: '/lms-sync/jobs', icon: '🔄', label: 'LMS Sync' },
    ]},
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">SR</div>
            <div>
              <div className="logo-text">Student Records</div>
              <div className="logo-subtitle">Management System</div>
            </div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(section => (
            <div key={section.section} className="nav-section">
              <div className="nav-section-title">{section.section}</div>
              {section.items.map(item => (
                <div
                  key={item.path}
                  className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">Student Record Management</div>
          <div className="topbar-actions">
            <button className="btn btn-secondary btn-sm">🔔</button>
            <button className="btn btn-secondary btn-sm">👤 Admin</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}