import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">Loan Management</h1>
        </div>
        <nav>
          <ul className="nav-links">
            <li>
              <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/applications" className={`nav-link ${location.pathname.startsWith('/applications') ? 'active' : ''}`}>
                Applications
              </Link>
            </li>
            <li>
              <Link to="/borrowers" className={`nav-link ${location.pathname.startsWith('/borrowers') ? 'active' : ''}`}>
                Borrowers
              </Link>
            </li>
            <li>
              <Link to="/documents" className={`nav-link ${location.pathname === '/documents' ? 'active' : ''}`}>
                Documents
              </Link>
            </li>
            <li>
              <Link to="/loan-officers" className={`nav-link ${location.pathname === '/loan-officers' ? 'active' : ''}`}>
                Loan Officers
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2>Loan Application Management System</h2>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;