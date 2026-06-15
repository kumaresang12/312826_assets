import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { list_notifications, mark_notification_read } from '../api-client';
import type { NotificationResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await list_notifications({ user_id: CURRENT_USER_ID, page_size: 5 });
      setNotifications(res.items);
      setUnreadCount(res.unread_count);
    } catch (e) { console.error(e); }
  };

  const handleNotificationClick = async (n: NotificationResponse) => {
    if (!n.is_read) {
      await mark_notification_read(n.id);
      loadNotifications();
    }
    if (n.task_id) navigate(`/tasks/${n.task_id}`);
    setShowNotifications(false);
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    if (path.startsWith('/worklist/my-tasks')) return 'My Tasks';
    if (path.startsWith('/worklist/team')) return 'Team Worklist';
    if (path.startsWith('/worklist/project')) return 'Project Worklist';
    if (path.startsWith('/tasks')) return 'Tasks';
    if (path.startsWith('/projects')) return 'Projects';
    if (path.startsWith('/teams')) return 'Teams';
    if (path.startsWith('/users')) return 'Users';
    if (path.startsWith('/marketplace')) return 'Marketplace';
    if (path.startsWith('/notifications')) return 'Notifications';
    if (path.startsWith('/settings')) return 'Settings';
    return 'Dashboard';
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">T</div>
          <span className="logo-text">TaskFlow</span>
        </div>
        <nav>
          <div className="nav-section">
            <div className="nav-section-title">Overview</div>
            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive && location.pathname === '/' ? 'active' : ''}`}>
              <span className="nav-icon">📊</span> Dashboard
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Worklist</div>
            <NavLink to="/worklist/my-tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">✓</span> My Tasks
            </NavLink>
            <NavLink to="/worklist/team" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👥</span> Team Worklist
            </NavLink>
            <NavLink to="/worklist/project" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📁</span> Project Worklist
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Management</div>
            <NavLink to="/tasks" className={({ isActive }) => `nav-link ${isActive && location.pathname === '/tasks' ? 'active' : ''}`}>
              <span className="nav-icon">📋</span> All Tasks
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive && location.pathname === '/projects' ? 'active' : ''}`}>
              <span className="nav-icon">📂</span> Projects
            </NavLink>
            <NavLink to="/teams" className={({ isActive }) => `nav-link ${isActive && location.pathname === '/teams' ? 'active' : ''}`}>
              <span className="nav-icon">🏢</span> Teams
            </NavLink>
            <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive && location.pathname === '/users' ? 'active' : ''}`}>
              <span className="nav-icon">👤</span> Users
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Other</div>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🛒</span> Marketplace
            </NavLink>
            <NavLink to="/notifications" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🔔</span> Notifications
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚙️</span> Settings
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <h1 className="page-title">{getPageTitle()}</h1>
          </div>
          <div className="topbar-right">
            <div style={{ position: 'relative' }}>
              <button className="topbar-btn" onClick={() => setShowNotifications(!showNotifications)}>
                🔔
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <span className="notification-dropdown-title">Notifications</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate('/notifications')}>View All</button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>You're all caught up!</div>
                    ) : notifications.map(n => (
                      <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                        <div className="notification-item-header">
                          <div className="notification-type-icon" style={{ background: 'var(--accent-blue)', opacity: 0.2 }}>📌</div>
                          <span className="notification-title">{n.title}</span>
                        </div>
                        <p className="notification-message">{n.message}</p>
                        <span className="notification-time">{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="user-avatar">JD</div>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}