import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/content', label: 'Content' },
    { path: '/leads', label: 'Leads' },
    { path: '/page-views', label: 'Page Views' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Product Launch</h1>
        <nav>
          <ul className="nav-list">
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
      <main className="main">
        {children}
      </main>
    </div>
  );
}