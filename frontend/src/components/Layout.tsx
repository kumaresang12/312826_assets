import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/phases', label: 'Migration Phases' },
    { path: '/services', label: 'Services' },
    { path: '/deployments', label: 'Deployments' },
  ];

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path.startsWith('/phases')) return 'Migration Phases';
    if (path.startsWith('/services')) return 'Services';
    if (path.startsWith('/deployments')) return 'Deployments';
    return 'Migration Management';
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Manager</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}