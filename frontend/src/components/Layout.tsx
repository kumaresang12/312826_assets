import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/requests', label: 'All Requests' },
    { path: '/categories', label: 'Categories' },
    { path: '/users', label: 'Users' },
    { path: '/sla-policies', label: 'SLA Policies' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Service Tracker</h1>
        <nav>
          <ul className="nav-menu">
            {navItems.map(item => (
              <li key={item.path} className="nav-item">
                <Link 
                  to={item.path} 
                  className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}