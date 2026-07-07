import { useLocation, Link } from 'react-router-dom'
import React from 'react'

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Employee Hub</h1>
        <nav>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            📊 Dashboard
          </Link>
          <Link to="/employees" className={`nav-link ${isActive('/employees') ? 'active' : ''}`}>
            👥 Employees
          </Link>
          <Link to="/documents" className={`nav-link ${isActive('/documents') ? 'active' : ''}`}>
            📄 Documents
          </Link>
          <Link to="/tasks" className={`nav-link ${isActive('/tasks') ? 'active' : ''}`}>
            ✅ Tasks
          </Link>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}