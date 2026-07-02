import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/pipelines', label: 'Pipelines', icon: '🔗' },
  { path: '/sync-jobs', label: 'Sync Jobs', icon: '🔄' },
  { path: '/transformation-rules', label: 'Rules', icon: '⚙️' },
  { path: '/error-logs', label: 'Error Logs', icon: '⚠️' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">ETL Manager</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <div
              key={item.path}
              className={`sidebar-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}