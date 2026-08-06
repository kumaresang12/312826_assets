import { NavLink, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
interface LayoutProps { children: ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/claims', label: 'Claims', icon: '📋' },
    { to: '/projects', label: 'Projects', icon: '📁' },
    { to: '/policy-rules', label: 'Policy Rules', icon: '📜' },
    { to: '/employees', label: 'Employees', icon: '👥' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">💰 Expense Flow</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`sidebar-link ${location.pathname.startsWith(link.to) ? 'active' : ''}`}
            >
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}