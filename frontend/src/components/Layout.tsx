import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1 className="sidebar-title">AJU Attendance</h1>
        <Link 
          to="/students" 
          className={`nav-link ${isActive('/students') ? 'active' : ''}`}
        >
          Students
        </Link>
        <Link 
          to="/attendance" 
          className={`nav-link ${isActive('/attendance') ? 'active' : ''}`}
        >
          Attendance
        </Link>
        <Link 
          to="/reports" 
          className={`nav-link ${isActive('/reports') ? 'active' : ''}`}
        >
          Reports
        </Link>
        <Link 
          to="/export" 
          className={`nav-link ${isActive('/export') ? 'active' : ''}`}
        >
          Export
        </Link>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}