import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Converter', icon: '💱' },
    { path: '/history', label: 'History', icon: '📊' },
    { path: '/rates', label: 'Rates', icon: '💹' }
  ];

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-logo">
          💰 Currency Converter
        </div>
        <ul className="sidebar-nav">
          {navItems.map((item) => (
            <li key={item.path} className="nav-item">
              <Link
                to={item.path}
                className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
              >
                <span>{item.icon}</span>
                {item.label}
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