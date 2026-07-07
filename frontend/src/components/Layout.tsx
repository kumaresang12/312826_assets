import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Leave Management</h1>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/leave-requests" className={isActive('/leave-requests') ? 'active' : ''}>
                Leave Requests
              </Link>
            </li>
            <li>
              <Link to="/employees" className={isActive('/employees') ? 'active' : ''}>
                Employees
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}