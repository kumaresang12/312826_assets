import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">SAP Service Management</h1>
        <nav>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/incidents" className={`nav-link ${isActive('/incidents') ? 'active' : ''}`}>
            Incidents
          </Link>
          <Link to="/systems" className={`nav-link ${isActive('/systems') ? 'active' : ''}`}>
            SAP Systems
          </Link>
          <Link to="/remediation" className={`nav-link ${isActive('/remediation') ? 'active' : ''}`}>
            Remediation
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}