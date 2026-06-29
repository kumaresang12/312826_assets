import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname.startsWith(path);
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🍽️ Swiss Delivery</div>
        <nav className="sidebar-nav">
          <NavLink to="/orders" className={`sidebar-link ${isActive('/orders') ? 'active' : ''}`}>
            📋 Orders
          </NavLink>
          <NavLink to="/menu" className={`sidebar-link ${isActive('/menu') ? 'active' : ''}`}>
            🍴 Menu
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}