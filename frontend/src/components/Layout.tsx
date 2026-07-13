import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/converter', label: 'Converter', icon: '💱' },
    { path: '/latest', label: 'Latest Rates', icon: '📊' },
    { path: '/historical', label: 'Historical', icon: '📈' },
    { path: '/conversions', label: 'History', icon: '📝' },
    { path: '/favorites', label: 'Favorites', icon: '⭐' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">💰 Currency App</div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={`sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              <span style={{ marginRight: '0.5rem' }}>{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1 className="topbar-title">Currency Converter</h1>
        </div>
        {children}
      </div>
    </div>
  );
}