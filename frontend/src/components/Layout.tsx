import { useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/employees', label: 'Employees', icon: '👥' },
    { path: '/departments', label: 'Departments', icon: '🏢' },
    { path: '/roles', label: 'Roles', icon: '🎭' },
    { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
    { path: '/me', label: 'Profile', icon: '👤' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Employee Management</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Employee Management'}
          </h2>
        </div>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}