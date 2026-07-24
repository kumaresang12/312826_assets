import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">School Attendance</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/students" className={`nav-link ${isActive('/students') ? 'active' : ''}`}>
            Students
          </Link>
          <Link to="/attendance" className={`nav-link ${isActive('/attendance') ? 'active' : ''}`}>
            Attendance
          </Link>
          <Link to="/bulk-attendance" className={`nav-link ${isActive('/bulk-attendance') ? 'active' : ''}`}>
            Bulk Attendance
          </Link>
          <Link to="/absence-requests" className={`nav-link ${isActive('/absence-requests') ? 'active' : ''}`}>
            Absence Requests
          </Link>
          <Link to="/classes" className={`nav-link ${isActive('/classes') ? 'active' : ''}`}>
            Classes
          </Link>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">School Attendance Management</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}