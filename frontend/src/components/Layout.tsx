import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-brand">
          School Attendance
        </div>
        <ul className="sidebar-nav">
          <li>
            <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>
              Dashboard
            </Link>
          </li>
          <li>
            <Link to="/students" className={location.pathname.startsWith('/students') ? 'active' : ''}>
              Students
            </Link>
          </li>
          <li>
            <Link to="/classes" className={location.pathname.startsWith('/classes') ? 'active' : ''}>
              Classes
            </Link>
          </li>
          <li>
            <Link to="/attendance" className={location.pathname.startsWith('/attendance') ? 'active' : ''}>
              Attendance
            </Link>
          </li>
          <li>
            <Link to="/me" className={location.pathname === '/me' ? 'active' : ''}>
              Profile
            </Link>
          </li>
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}