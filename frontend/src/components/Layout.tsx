import { NavLink, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
interface LayoutProps { children: ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/patients', label: 'Patients', icon: '🏥' },
    { path: '/tasks', label: 'Tasks', icon: '✅' },
    { path: '/medications', label: 'Medications', icon: '💊' },
    { path: '/staff', label: 'Staff', icon: '👨‍⚕️' },
    { path: '/departments', label: 'Departments', icon: '🏢' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🏥 ClinicalFlow</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}>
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