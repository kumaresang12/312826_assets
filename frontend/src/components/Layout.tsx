import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👥' },
  { path: '/verifications', label: 'Verifications', icon: '✓' },
  { path: '/consents', label: 'Consents', icon: '📋' },
  { path: '/audit-logs', label: 'Audit Logs', icon: '📜' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">Student Onboarding</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}