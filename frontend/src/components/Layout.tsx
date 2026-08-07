import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navLinks = [
    { path: '/campaigns', label: 'Campaigns' },
    { path: '/leads', label: 'Leads' },
    { path: '/sales-alerts', label: 'Sales Alerts' },
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-brand">
          Marketing Hub
        </div>
        <nav>
          {navLinks.map((link) => (
            <a
              key={link.path}
              href={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}