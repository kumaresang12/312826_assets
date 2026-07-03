import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

const navLinks = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/projects', label: 'Projects' },
  { path: '/components', label: 'Components' },
  { path: '/teams', label: 'Teams' }
];

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Hub</h1>
        </div>
        <nav className="sidebar-nav">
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
        <div className="topbar">
          <h2 className="page-title">
            {navLinks.find(link => link.path === location.pathname)?.label || 'Migration Management'}
          </h2>
        </div>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Layout;