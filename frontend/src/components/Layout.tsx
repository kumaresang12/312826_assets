import { useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/applications', label: 'Applications' },
    { path: '/customers', label: 'Customers' },
    { path: '/documents', label: 'Documents' },
    { path: '/audit-logs', label: 'Audit Logs' }
  ];

  const getPageTitle = () => {
    const item = navItems.find(item => location.pathname.startsWith(item.path));
    return item ? item.label : 'Loan Platform';
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Loan Platform</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <a
              key={item.path}
              className={`nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;