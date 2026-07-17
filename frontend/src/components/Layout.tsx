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
        <h1 className="sidebar-title">Hospital Manager</h1>
        <ul className="nav-links">
          <li>
            <Link
              to="/patients"
              className={`nav-link ${location.pathname === '/patients' ? 'active' : ''}`}
            >
              Patients
            </Link>
          </li>
          <li>
            <Link
              to="/doctors"
              className={`nav-link ${location.pathname === '/doctors' ? 'active' : ''}`}
            >
              Doctors
            </Link>
          </li>
          <li>
            <Link
              to="/appointments"
              className={`nav-link ${location.pathname === '/appointments' ? 'active' : ''}`}
            >
              Appointments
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