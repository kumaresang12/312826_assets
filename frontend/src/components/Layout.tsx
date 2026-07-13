import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/login')
  }

  const navItems = [
    { path: '/employees', label: 'Employees' },
    { path: '/departments', label: 'Departments' },
    { path: '/roles', label: 'Roles' },
    { path: '/audit-logs', label: 'Audit Trail' },
    { path: '/me', label: 'Profile' }
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <h2>Employee Management</h2>
        <nav>
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
          <button onClick={handleLogout} className="nav-link" style={{ border: 'none', background: 'none', textAlign: 'left', width: '100%' }}>
            Logout
          </button>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}

export default Layout