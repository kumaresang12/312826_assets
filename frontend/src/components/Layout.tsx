import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <h1>🚛 Transport Manager</h1>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link 
                to="/vehicles" 
                className={`nav-link ${location.pathname === '/vehicles' ? 'active' : ''}`}
              >
                <span className="nav-icon">🚐</span>
                Vehicles
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/drivers" 
                className={`nav-link ${location.pathname === '/drivers' ? 'active' : ''}`}
              >
                <span className="nav-icon">👨‍💼</span>
                Drivers
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/deliveries" 
                className={`nav-link ${location.pathname === '/deliveries' ? 'active' : ''}`}
              >
                <span className="nav-icon">📦</span>
                Deliveries
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/tracking" 
                className={`nav-link ${location.pathname === '/tracking' ? 'active' : ''}`}
              >
                <span className="nav-icon">📍</span>
                Tracking
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout