import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">Student Portal</div>
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Dashboard
        </NavLink>
        <NavLink 
          to="/students" 
          className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith('/students') ? 'active' : ''}`}
        >
          Students
        </NavLink>
        <NavLink 
          to="/documents" 
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Documents
        </NavLink>
        <NavLink 
          to="/housing" 
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Housing
        </NavLink>
        <NavLink 
          to="/appointments" 
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Appointments
        </NavLink>
        <NavLink 
          to="/advisors" 
          className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith('/advisors') ? 'active' : ''}`}
        >
          Advisors
        </NavLink>
        <NavLink 
          to="/payments" 
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          Payments
        </NavLink>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}