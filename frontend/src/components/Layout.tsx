import { useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">CloudCost</h1>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <a href="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
                Dashboard
              </a>
            </li>
            <li>
              <a href="/accounts" className={isActive('/accounts') ? 'active' : ''}>
                Cloud Accounts
              </a>
            </li>
            <li>
              <a href="/cost-data" className={isActive('/cost-data') ? 'active' : ''}>
                Cost Data
              </a>
            </li>
            <li>
              <a href="/alerts" className={isActive('/alerts') ? 'active' : ''}>
                Alerts
              </a>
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

export default Layout;