import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span>✓</span> TaskFlow
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
            <span>📋</span> Tasks
          </NavLink>
          <NavLink to="/categories" className={`nav-link ${isActive('/categories') ? 'active' : ''}`}>
            <span>🏷️</span> Categories
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}