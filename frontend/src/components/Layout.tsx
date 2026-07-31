import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/work-orders', label: 'Work Orders', icon: '📋' },
    { path: '/inspections', label: 'Inspections', icon: '✓' },
    { path: '/defects', label: 'Defects', icon: '⚠' },
    { path: '/pack', label: 'Pack Station', icon: '📦' },
    { path: '/serial-numbers', label: 'Serial Numbers', icon: '🔢' },
    { path: '/admin/defect-codes', label: 'Defect Codes', icon: '⚙' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">MES Final Test</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive || (item.path !== '/' && location.pathname.startsWith(item.path)) ? 'active' : ''}`}>
              <span>{item.icon}</span><span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}