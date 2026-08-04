import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()
  
  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/attendance', label: 'Mark Attendance' },
    { path: '/students', label: 'Students' },
    { path: '/reports', label: 'Reports' },
    { path: '/classes', label: 'Classes' },
    { path: '/users', label: 'Users' },
    { path: '/settings', label: 'Settings' }
  ]

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Attendance System</h1>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2>Student Attendance Management</h2>
          <div>Welcome, User</div>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Layout