import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/invoices', label: 'Invoices', icon: '📄' },
    { path: '/suppliers', label: 'Suppliers', icon: '🏢' },
    { path: '/payments', label: 'Payments', icon: '💳' },
    { path: '/approval-rules', label: 'Approval Rules', icon: '⚙️' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Invoice Workflow</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `sidebar-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}