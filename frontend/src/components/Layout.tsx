import { NavLink, Outlet, useLocation } from 'react-router-dom';
export default function Layout() {
  const location = useLocation();
  const navItems = [
    { section: 'Main', items: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/students', label: 'Students', icon: '🎓' },
      { path: '/courses', label: 'Courses', icon: '📚' },
      { path: '/attendance', label: 'Attendance', icon: '✅' },
    ]},
    { section: 'Academic', items: [
      { path: '/terms', label: 'Terms', icon: '📅' },
      { path: '/departments', label: 'Departments', icon: '🏛️' },
      { path: '/enrollments', label: 'Enrollments', icon: '📝' },
    ]},
    { section: 'Reports', items: [
      { path: '/reports', label: 'Reports', icon: '📈' },
      { path: '/report-schedules', label: 'Schedules', icon: '⏰' },
    ]},
    { section: 'Integration', items: [
      { path: '/sis-integrations', label: 'SIS Integrations', icon: '🔗' },
      { path: '/sis-sync-jobs', label: 'Sync Jobs', icon: '🔄' },
      { path: '/offline-sync', label: 'Offline Sync', icon: '📱' },
    ]},
    { section: 'Admin', items: [
      { path: '/users', label: 'Users', icon: '👥' },
      { path: '/alert-rules', label: 'Alert Rules', icon: '🔔' },
      { path: '/notifications', label: 'Notifications', icon: '📬' },
      { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
    ]},
    { section: 'Settings', items: [
      { path: '/settings/system', label: 'System', icon: '⚙️' },
      { path: '/settings/user', label: 'Preferences', icon: '👤' },
    ]},
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">🎓</div>
          <span className="brand-text">EduTrack</span>
        </div>
        {navItems.map(section => (
          <nav key={section.section} className="nav-section">
            <div className="nav-section-title">{section.section}</div>
            {section.items.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        ))}
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}