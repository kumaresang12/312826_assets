import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { path: '/customers', label: 'Customers', icon: '👥' },
    { path: '/send-otp', label: 'Send OTP', icon: '📱' },
    { path: '/verify-otp', label: 'Verify OTP', icon: '✅' },
    { path: '/consents', label: 'GDPR Consents', icon: '🛡️' },
    { path: '/logs', label: 'Audit Logs', icon: '📋' },
    { path: '/verify-email', label: 'Verify Email', icon: '📧' }
  ]

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Customer Portal</h1>
        </div>
        <nav>
          <ul className="nav-menu">
            {navItems.map((item) => (
              <li key={item.path} className="nav-item">
                <button
                  onClick={() => navigate(item.path)}
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  <span>{item.icon}</span>
                  {item.label}
                </button>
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