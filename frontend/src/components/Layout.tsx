import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/books', label: 'Books' },
    { path: '/members', label: 'Members' },
    { path: '/loans', label: 'Loans' },
    { path: '/return', label: 'Return' },
    { path: '/fines', label: 'Fines' },
    { path: '/pay', label: 'Pay Fines' },
  ]

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">
          Library Management
        </div>
        <nav>
          <ul className="nav-menu">
            {navItems.map(item => (
              <li key={item.path} className="nav-item">
                <Link 
                  to={item.path} 
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}