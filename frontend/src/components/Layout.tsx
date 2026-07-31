import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <main className="main-content">{children}</main>
      <nav className="bottom-nav">
        <NavLink to="/converter" className={`nav-item ${isActive('/converter') ? 'active' : ''}`}>
          <span className="nav-icon">💱</span>
          <span>Convert</span>
        </NavLink>
        <NavLink to="/history" className={`nav-item ${isActive('/history') ? 'active' : ''}`}>
          <span className="nav-icon">📋</span>
          <span>History</span>
        </NavLink>
        <NavLink to="/settings" className={`nav-item ${isActive('/settings') ? 'active' : ''}`}>
          <span className="nav-icon">⚙️</span>
          <span>Settings</span>
        </NavLink>
      </nav>
    </div>
  );
}