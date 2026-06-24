import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { get_notifications, mark_notification_read, mark_all_notifications_read, logout_user } from '../api-client';
import type { NotificationResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const getPageTitle = () => {
    if (location.pathname === '/dashboard') return 'Dashboard';
    if (location.pathname === '/profile') return 'Profile';
    if (location.pathname === '/notifications') return 'Notifications';
    return 'Student Portal';
  };
  const loadNotifications = async () => {
    setLoadingNotifications(true);
    try {
      const data = await get_notifications({ page_size: 10 });
      setNotifications(data.items);
      setUnreadCount(data.unread_count);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNotifications(false);
    }
  };
  useEffect(() => {
    loadNotifications();
  }, []);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const handleNotificationClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (e) {
        console.error(e);
      }
    }
    if (notification.action_url) {
      setShowNotifications(false);
      navigate(notification.action_url);
    }
  };
  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };
  const handleLogout = async () => {
    try {
      await logout_user();
    } catch (e) {
      console.error(e);
    }
    localStorage.removeItem('access_token');
    navigate('/login');
  };
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🎓 Student Portal</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📊</span>
            Dashboard
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">👤</span>
            Profile
          </NavLink>
        </nav>
      </aside>
      <div className="main-content">
        <header className="header">
          <h1 className="header-title">{getPageTitle()}</h1>
          <div className="header-actions">
            <div style={{ position: 'relative' }} ref={dropdownRef}>
              <button className="notification-btn" onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) loadNotifications(); }}>
                🔔
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <strong>Notifications</strong>
                    {unreadCount > 0 && (
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={handleMarkAllRead}>
                        Mark All Read
                      </button>
                    )}
                  </div>
                  <div className="notification-list">
                    {loadingNotifications ? (
                      <div className="notification-empty">Loading...</div>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <div style={{ fontSize: '32px', marginBottom: '8px' }}>📭</div>
                        No notifications
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                          <div className="notification-title">
                            <span className={`pill pill-${n.type}`} style={{ marginRight: '8px' }}>{n.type}</span>
                            {n.title}
                          </div>
                          <div className="notification-message">{n.message}</div>
                          <div className="notification-time">{formatTime(n.created_at)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}