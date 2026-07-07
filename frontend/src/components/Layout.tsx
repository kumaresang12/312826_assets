import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/checkin', label: 'Check In', icon: '📱' },
    { path: '/attendance', label: 'Attendance', icon: '📊' },
    { path: '/students', label: 'Students', icon: '👥' },
    { path: '/classes', label: 'Classes', icon: '🏫' },
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Campus Attendance</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="page-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Campus Attendance'}
          </h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}