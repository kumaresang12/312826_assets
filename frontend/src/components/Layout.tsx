import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🛒 StoreFront</div>
        <ul className="sidebar-nav">
          <li>
            <NavLink to="/" className={location.pathname === '/' ? 'active' : ''}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
              </svg>
              Products
            </NavLink>
          </li>
        </ul>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}