import React from 'react';
import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/job-requisitions', label: 'Job Requisitions', icon: '📝' },
    { path: '/applications', label: 'Applications', icon: '👥' },
    { path: '/interviews', label: 'Interviews', icon: '🤝' },
    { path: '/offers', label: 'Offers', icon: '💼' },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          Recruitment Hub
        </div>
        <nav>
          <ul className="sidebar-nav">
            {navItems.map((item) => (
              <li key={item.path} className="sidebar-nav-item">
                <Link
                  to={item.path}
                  className={`sidebar-nav-link ${
                    location.pathname.startsWith(item.path) ? 'active' : ''
                  }`}
                >
                  <span className="sidebar-nav-icon">{item.icon}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">Recruitment Automation</h1>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}