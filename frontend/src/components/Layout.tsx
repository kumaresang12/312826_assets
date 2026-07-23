import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/players', label: 'Players' },
    { path: '/sessions', label: 'Sessions' },
    { path: '/leaderboards', label: 'Leaderboards' }
  ];

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/players': return 'Players';
      case '/sessions': return 'Game Sessions';
      case '/leaderboards': return 'Leaderboards';
      default: return 'ChronoQuest Admin';
    }
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">ChronoQuest</div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <a
              key={item.path}
              href="#"
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1 className="page-title">{getPageTitle()}</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}