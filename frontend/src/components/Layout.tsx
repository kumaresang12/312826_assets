import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Calculator</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li className="sidebar-nav-item">
              <Link 
                to="/calculator" 
                className={`sidebar-nav-link ${location.pathname === '/calculator' ? 'active' : ''}`}
              >
                Calculator
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/history" 
                className={`sidebar-nav-link ${location.pathname === '/history' ? 'active' : ''}`}
              >
                History
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/settings" 
                className={`sidebar-nav-link ${location.pathname === '/settings' ? 'active' : ''}`}
              >
                Settings
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}