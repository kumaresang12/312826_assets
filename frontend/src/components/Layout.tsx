import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="app-container">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Hub</h1>
        </div>
        <div className="nav-menu">
          <Link 
            to="/projects" 
            className={`nav-item ${location.pathname.startsWith('/projects') ? 'active' : ''}`}
          >
            Projects
          </Link>
          <Link 
            to="/components" 
            className={`nav-item ${location.pathname.startsWith('/components') ? 'active' : ''}`}
          >
            Components
          </Link>
          <Link 
            to="/test-suites" 
            className={`nav-item ${location.pathname.startsWith('/test-suites') ? 'active' : ''}`}
          >
            Test Suites
          </Link>
        </div>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}