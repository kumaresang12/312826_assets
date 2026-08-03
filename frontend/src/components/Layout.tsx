import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/', label: 'Currency Converter' },
    { path: '/favorites', label: 'Favorites' },
    { path: '/history', label: 'History' },
  ];

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1 className="sidebar-title">Currency Converter</h1>
        <ul className="nav-links">
          {navLinks.map(link => (
            <li key={link.path}>
              <Link
                to={link.path}
                className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;