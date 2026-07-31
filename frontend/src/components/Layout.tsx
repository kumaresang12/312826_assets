import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Compliance Intel</h1>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link to="/documents" className={isActive('/documents') ? 'active' : ''}>
                Documents
              </Link>
            </li>
            <li>
              <Link to="/entities" className={isActive('/entities') ? 'active' : ''}>
                Entities
              </Link>
            </li>
            <li>
              <Link to="/qa" className={isActive('/qa') ? 'active' : ''}>
                Q&A Search
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">Document Intelligence Platform</h1>
        </header>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Layout;