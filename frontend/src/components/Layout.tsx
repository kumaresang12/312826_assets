import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/rejection-emails', label: 'Email Queue', icon: '📧' },
    { path: '/candidates', label: 'Candidates', icon: '👥' },
    { path: '/email-templates', label: 'Templates', icon: '📝' },
    { path: '/audit-logs', label: 'Audit Logs', icon: '📋' }
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">📨 Email Automation</div>
        <nav>
          <ul className="sidebar-nav">
            {navItems.map(item => (
              <li key={item.path}>
                <NavLink to={item.path} className={location.pathname.startsWith(item.path) ? 'active' : ''}>
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}