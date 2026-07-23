import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, User as UserIcon, Settings } from 'lucide-react';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../api-client';
import type { User, Notification } from '../types';

interface TopbarProps {
  user: User;
  onLogout: () => void;
}

const pathTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/requests/new': 'New Request',
  '/requests': 'All Requests',
  '/my-requests': 'My Requests',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export default function Topbar({ user, onLogout }: TopbarProps) {
  const location = useLocation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    loadNotifications();
  }, [user.id]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await getNotifications(user.id);
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const handleMarkRead = async (notificationId: string) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  const currentPath = location.pathname;
  const pageTitle = pathTitles[currentPath] || 
    (currentPath.startsWith('/requests/') ? 'Request Details' : 'Dashboard');

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <nav className="breadcrumb">
          <Link to="/dashboard" style={{ color: 'var(--color-slate-500)' }}>Home</Link>
          <ChevronRight size={14} className="breadcrumb-separator" />
          <span className="breadcrumb-current">{pageTitle}</span>
        </nav>
      </div>

      <div className="topbar-right">
        <div className="dropdown" ref={notifRef}>
          <button
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div className="dropdown-menu" style={{ width: '360px', right: 0 }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                padding: 'var(--spacing-3) var(--spacing-4)',
                borderBottom: '1px solid var(--color-slate-200)',
              }}>
                <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-primary-600)',
                      fontSize: 'var(--font-size-xs)',
                      cursor: 'pointer',
                    }}
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ 
                    padding: 'var(--spacing-6)', 
                    textAlign: 'center',
                    color: 'var(--color-slate-500)',
                    fontSize: 'var(--font-size-sm)',
                  }}>
                    No notifications
                  </div>
                ) : (
                  notifications.slice(0, 5).map((notif) => (
                    <Link
                      key={notif.id}
                      to={notif.link || '#'}
                      className="dropdown-item"
                      style={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: 'var(--spacing-1)',
                        background: notif.is_read ? 'transparent' : 'var(--color-primary-50)',
                      }}
                      onClick={() => {
                        if (!notif.is_read) handleMarkRead(notif.id);
                        setShowNotifications(false);
                      }}
                    >
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between',
                        width: '100%',
                      }}>
                        <span style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                          {notif.title}
                        </span>
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-slate-400)' }}>
                          {formatTime(notif.created_at)}
                        </span>
                      </div>
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-slate-500)' }}>
                        {notif.message}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="dropdown" ref={userMenuRef}>
          <div
            className="user-menu"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="user-avatar">{getInitials(user.name)}</div>
            <div className="user-info">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role}</span>
            </div>
          </div>

          {showUserMenu && (
            <div className="dropdown-menu">
              <Link to="/settings" className="dropdown-item" onClick={() => setShowUserMenu(false)}>
                <UserIcon size={16} />
                My Profile
              </Link>
              <Link to="/settings" className="dropdown-item" onClick={() => setShowUserMenu(false)}>
                <Settings size={16} />
                Preferences
              </Link>
              <div className="dropdown-divider" />
              <button className="dropdown-item danger" onClick={onLogout}>
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
