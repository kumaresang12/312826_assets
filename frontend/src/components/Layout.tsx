import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navLinks = [
    { path: '/projects', label: 'Projects' },
    { path: '/tasks', label: 'Tasks' },
    { path: '/users', label: 'Users' }
  ]

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">TaskManager</h1>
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
          <h2 className="page-title">
            {navLinks.find(link => link.path === location.pathname)?.label || 'TaskManager'}
          </h2>
        </div>
        <div className="content">
          {children}
        </div>
      </div>
    </div>
  )
}