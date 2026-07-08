import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/services', label: 'Services' },
    { path: '/endpoints', label: 'Endpoints' },
    { path: '/test-results', label: 'Test Results' },
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Hub</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <header className="topbar">
          <h2>Microservices Migration Dashboard</h2>
        </header>
        <main className="page-container">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;