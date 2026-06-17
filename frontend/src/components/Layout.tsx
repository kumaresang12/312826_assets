import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/students', label: 'Students', icon: '👥' },
    { to: '/exams', label: 'Exams', icon: '📝' },
    { to: '/registrations', label: 'Registrations', icon: '📋' },
    { to: '/results', label: 'Results', icon: '🏆' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">ExamTrack</div>
        <ul className="sidebar-nav">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} className={({ isActive }) => isActive && location.pathname === item.to ? 'active' : ''}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}