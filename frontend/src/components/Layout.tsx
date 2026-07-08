import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/restaurants', label: 'Restaurants' },
    { path: '/offers', label: 'Offers' },
    { path: '/orders', label: 'Orders' },
    { path: '/loyalty/points', label: 'Loyalty' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1>LocalBites</h1>
        <nav className="nav-links">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}