import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/profile', label: 'Profile' },
    { path: '/dependents', label: 'Dependents' },
    { path: '/coverage', label: 'Coverage' },
    { path: '/claims', label: 'Claims' },
    { path: '/admin/members', label: 'Members' },
    { path: '/admin/dependents', label: 'Manage Dependents' },
    { path: '/admin/plans', label: 'Plans' },
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">HealthDash</h1>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map((link) => (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2>Health Insurance Portal</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}