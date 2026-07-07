import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/tickets', label: 'Tickets' },
    { path: '/agents', label: 'Agents' },
    { path: '/categories', label: 'Categories' },
    { path: '/teams', label: 'Teams' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">IT Support</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}