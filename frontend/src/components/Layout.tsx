import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/patients', label: 'Patients' },
    { path: '/appointments', label: 'Appointments' },
    { path: '/billing', label: 'Billing' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/users', label: 'Users' },
  ]

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/patients': return 'Patients'
      case '/appointments': return 'Appointments'
      case '/billing': return 'Billing'
      case '/inventory': return 'Inventory'
      case '/users': return 'Users'
      default: return 'Hospital Management'
    }
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital MS</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>{getPageTitle()}</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}