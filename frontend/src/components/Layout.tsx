import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navigation = [
    { name: 'Tickets', href: '/tickets' },
    { name: 'Agents', href: '/agents' },
    { name: 'Customers', href: '/customers' }
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Support Center</h1>
        <nav>
          <ul className="nav-list">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={`nav-link ${location.pathname.startsWith(item.href) ? 'active' : ''}`}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}