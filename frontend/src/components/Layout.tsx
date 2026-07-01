import { NavLink, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/applications', label: 'Applications', icon: '📋' },
    { path: '/customers', label: 'Customers', icon: '👥' },
    { path: '/audit-logs', label: 'Audit Logs', icon: '📝' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">🏦 Loan Portal</div>
        <nav>
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
            >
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