import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/audit-logs', label: 'Audit Logs' },
    { path: '/incidents', label: 'Incidents' },
    { path: '/compliance-checks', label: 'Compliance' }
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Compliance Manager</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <a
              key={item.path}
              href={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2>Compliance Management Platform</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}