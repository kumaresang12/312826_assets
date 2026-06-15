import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/documents', label: 'Documents', icon: '📄' },
  { path: '/extraction-jobs', label: 'Extraction Jobs', icon: '⚙️' },
  { path: '/validation-rules', label: 'Validation Rules', icon: '✓' },
  { path: '/workflows', label: 'Workflows', icon: '🔄' },
  { path: '/agents', label: 'Agents', icon: '🤖' },
  { path: '/configurations', label: 'Configurations', icon: '⚡' },
  { path: '/integrations', label: 'Integrations', icon: '🔗' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">📑</div>
          <span className="logo-text">DocPipeline</span>
        </div>
        <nav className="nav-section">
          <div className="nav-section-title">Navigation</div>
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive || (item.path !== '/' && location.pathname.startsWith(item.path)) ? 'active' : ''}`}
              end={item.path === '/'}
            >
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