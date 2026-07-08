import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Hub</h1>
        </div>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link 
                to="/dashboard" 
                className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
              >
                Dashboard
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/services" 
                className={`nav-link ${location.pathname.startsWith('/services') ? 'active' : ''}`}
              >
                Services
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/validation" 
                className={`nav-link ${location.pathname === '/validation' ? 'active' : ''}`}
              >
                Validation
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/checklist" 
                className={`nav-link ${location.pathname === '/checklist' ? 'active' : ''}`}
              >
                Checklist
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

export default Layout;