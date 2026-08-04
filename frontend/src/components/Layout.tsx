import { useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/incidents', label: 'Incidents' },
    { path: '/anomalies', label: 'Anomalies' },
    { path: '/recommendations', label: 'Recommendations' },
    { path: '/operations', label: 'Operations' },
    { path: '/audit', label: 'Audit' }
  ];

  const currentPage = navItems.find(item => item.path === location.pathname);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">SAP Operations</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <div className="top-bar">
          <h1>{currentPage?.label || 'SAP Operations Intelligence'}</h1>
        </div>
        <div className="page-container">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Layout;