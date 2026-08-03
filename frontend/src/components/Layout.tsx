import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navLinks = [
    { path: '/profile', label: 'Profile' },
    { path: '/applications', label: 'Applications' },
    { path: '/documents', label: 'Documents' },
    { path: '/programs', label: 'Programs' },
    { path: '/analytics', label: 'Analytics' }
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">PACE Platform</div>
        <nav>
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
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}