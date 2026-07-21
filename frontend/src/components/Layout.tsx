import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital PMS</h1>
        </div>
        <nav>
          <NavLink
            to="/patients"
            className={`nav-link ${location.pathname === '/patients' ? 'active' : ''}`}
          >
            Patients
          </NavLink>
          <NavLink
            to="/appointments"
            className={`nav-link ${location.pathname === '/appointments' ? 'active' : ''}`}
          >
            Appointments
          </NavLink>
          <NavLink
            to="/medical-records"
            className={`nav-link ${location.pathname === '/medical-records' ? 'active' : ''}`}
          >
            Medical Records
          </NavLink>
          <NavLink
            to="/providers"
            className={`nav-link ${location.pathname === '/providers' ? 'active' : ''}`}
          >
            Providers
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout