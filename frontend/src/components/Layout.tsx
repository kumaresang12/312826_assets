import { NavLink, useLocation } from 'react-router-dom'
interface LayoutProps { children: React.ReactNode }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const getPageTitle = () => {
    const path = location.pathname.split('/')[1] || 'dashboard'
    return path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' ')
  }
  const navItems = [
    { section: 'Overview', items: [
      { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      { path: '/dashboard/overview', label: 'Statistics', icon: '📈' },
      { path: '/dashboard/real-time', label: 'Real-time', icon: '⚡' },
      { path: '/dashboard/alerts', label: 'Alerts', icon: '🔔' },
    ]},
    { section: 'Academics', items: [
      { path: '/students', label: 'Students', icon: '👨‍🎓' },
      { path: '/programs', label: 'Programs', icon: '📚' },
      { path: '/batches', label: 'Batches', icon: '📋' },
      { path: '/courses', label: 'Courses', icon: '📖' },
      { path: '/enrollments', label: 'Enrollments', icon: '✍️' },
    ]},
    { section: 'Attendance', items: [
      { path: '/attendance-sessions', label: 'Sessions', icon: '📅' },
      { path: '/attendance-records', label: 'Records', icon: '✅' },
      { path: '/schedules', label: 'Schedules', icon: '🗓️' },
      { path: '/leave-requests', label: 'Leave Requests', icon: '📝' },
    ]},
    { section: 'Resources', items: [
      { path: '/instructors', label: 'Instructors', icon: '👨‍🏫' },
      { path: '/departments', label: 'Departments', icon: '🏢' },
      { path: '/rooms', label: 'Rooms', icon: '🚪' },
    ]},
    { section: 'System', items: [
      { path: '/reports', label: 'Reports', icon: '📑' },
      { path: '/notifications', label: 'Notifications', icon: '💬' },
      { path: '/users', label: 'Users', icon: '👥' },
      { path: '/settings', label: 'Settings', icon: '⚙️' },
      { path: '/audit-logs', label: 'Audit Logs', icon: '📜' },
    ]},
  ]
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">A</div>
            <span>AttendPro</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(section => (
            <div key={section.section} className="nav-section">
              <div className="nav-section-title">{section.section}</div>
              {section.items.map(item => (
                <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <div className="avatar">AD</div>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  )
}