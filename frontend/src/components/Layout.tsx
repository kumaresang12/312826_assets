import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/tickets', label: 'Tickets' },
    { path: '/agents', label: 'Agents' },
    { path: '/workload', label: 'Workload' },
    { path: '/queues', label: 'Queues' },
    { path: '/metrics', label: 'SLA Metrics' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Support Desk</h1>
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
        {children}
      </div>
    </div>
  );
}