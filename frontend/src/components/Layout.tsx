import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { list_notifications, mark_notification_read } from '../api-client';
import type { Notification } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const loadNotifications = async () => {
    try {
      const res = await list_notifications({ user_id: MOCK_USER_ID, page_size: 5 });
      setNotifications(res.items);
      setUnreadCount(res.unread_count);
    } catch (e) {
      console.error(e);
    }
  };
  const handleBellClick = () => {
    if (!showNotifications) loadNotifications();
    setShowNotifications(!showNotifications);
  };
  const handleNotificationClick = async (n: Notification) => {
    if (!n.is_read) {
      try {
        await mark_notification_read(n.id);
        setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, is_read: true } : item));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (e) {
        console.error(e);
      }
    }
    setShowNotifications(false);
    if (n.task_id) navigate(`/tasks/${n.task_id}`);
  };
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/worklist', label: 'My Worklist', icon: '📋' },
    { path: '/tasks', label: 'Tasks', icon: '✅' },
    { path: '/projects', label: 'Projects', icon: '📁' },
    { path: '/teams', label: 'Teams', icon: '👥' },
    { path: '/marketplace', label: 'Marketplace', icon: '🛒' },
    { path: '/users', label: 'Users', icon: '👤' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">✓</div>
            <span>TaskFlow</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`}
              >
                <span className="nav-link-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <div className="main-wrapper">
        <header className="header">
          <div className="header-search">
            <span>🔍</span>
            <input type="text" placeholder="Search tasks, projects, users..." />
          </div>
          <div className="header-actions">
            <div style={{ position: 'relative' }}>
              <button className="header-icon-btn" onClick={handleBellClick}>
                🔔
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>
              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 8,
                  width: 360,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 200
                }}>
                  <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>Notifications</span>
                    <button className="btn btn-sm btn-secondary" onClick={() => { setShowNotifications(false); navigate('/notifications'); }}>View All</button>
                  </div>
                  <div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          className={`notification-item ${!n.is_read ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className={`notification-icon ${n.type}`}>
                            {n.type === 'task_assigned' ? '📌' : n.type === 'task_updated' ? '✏️' : n.type === 'comment_added' ? '💬' : n.type === 'due_date_reminder' ? '⏰' : '👋'}
                          </div>
                          <div className="notification-content">
                            <div className="notification-title">{n.title}</div>
                            <div className="notification-message">{n.message}</div>
                          </div>
                          {!n.is_read && <div className="unread-dot" />}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="user-avatar">JD</div>
          </div>
        </header>
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}