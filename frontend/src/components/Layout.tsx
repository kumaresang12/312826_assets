import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">📝 MDX Blog</div>
        <div className="sidebar-section">
          <div className="sidebar-section-title">Public</div>
          <ul className="sidebar-nav">
            <li>
              <NavLink to="/" className={`sidebar-link ${location.pathname === '/' ? 'active' : ''}`}>
                📰 Blog Home
              </NavLink>
            </li>
          </ul>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-section-title">Author</div>
          <ul className="sidebar-nav">
            <li>
              <NavLink to="/dashboard" className={`sidebar-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                📊 Dashboard
              </NavLink>
            </li>
            <li>
              <NavLink to="/dashboard/posts" className={`sidebar-link ${isActive('/dashboard/posts') ? 'active' : ''}`}>
                📄 My Posts
              </NavLink>
            </li>
          </ul>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-section-title">Admin</div>
          <ul className="sidebar-nav">
            <li>
              <NavLink to="/admin/users" className={`sidebar-link ${isActive('/admin/users') ? 'active' : ''}`}>
                👥 Users
              </NavLink>
            </li>
            <li>
              <NavLink to="/admin/tags" className={`sidebar-link ${isActive('/admin/tags') ? 'active' : ''}`}>
                🏷️ Tags
              </NavLink>
            </li>
          </ul>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}