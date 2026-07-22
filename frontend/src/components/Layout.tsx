import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isAuthPage = ['/login', '/register', '/logout'].includes(location.pathname);

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Expense Tracker</div>
        <nav>
          <ul className="sidebar-nav">
            <li className="sidebar-nav-item">
              <Link 
                to="/dashboard" 
                className={`sidebar-nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
              >
                Dashboard
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/expenses" 
                className={`sidebar-nav-link ${location.pathname === '/expenses' ? 'active' : ''}`}
              >
                Expenses
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/categories" 
                className={`sidebar-nav-link ${location.pathname === '/categories' ? 'active' : ''}`}
              >
                Categories
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/me" 
                className={`sidebar-nav-link ${location.pathname === '/me' ? 'active' : ''}`}
              >
                Profile
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/logout" 
                className="sidebar-nav-link"
              >
                Logout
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