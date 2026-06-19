import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/workloads', label: 'Workloads', icon: '📦' },
    { path: '/validations', label: 'Validations', icon: '✅' },
    { path: '/configurations', label: 'Configurations', icon: '📄' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">☁️ Migration Tracker</div>
        </div>
        <ul className="nav-list">
          {navItems.map(item => (
            <li
              key={item.path}
              className={`nav-item ${location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path)) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}