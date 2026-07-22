import { useState, useRef, useEffect } from 'react';
import { Bell, Menu, ChevronDown } from 'lucide-react';
import type { User, Notification as NotificationType } from '../types';

interface TopbarProps {
  user: User;
  title: string;
  notifications: NotificationType[];
  onToggleSidebar: () => void;
  onMarkNotificationRead: (id: string) => void;
  onLogout: () => void;
}

export function Topbar({
  user,
  title,
  notifications,
  onToggleSidebar,
  onMarkNotificationRead,
  onLogout,
}: TopbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatRole = (role: string) => {
    return role
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="topbar-hamburger" onClick={onToggleSidebar}>
          <Menu size={24} />
        </button>
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        <div ref={notificationRef} style={{ position: 'relative' }}>
          <button
            className="topbar-notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="topbar-notifications-badge">{unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-dropdown-header">
                <span className="notification-dropdown-title">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="text-secondary" style={{ fontSize: '12px' }}>
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <div className="notification-list">
                {notifications.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center' }}>
                    <p className="text-secondary">No notifications</p>
                  </div>
                ) : (
                  notifications.slice(0, 10).map((notification) => (
                    <div
                      key={notification.id}
                      className={`notification-item ${
                        !notification.is_read ? 'unread' : ''
                      }`}
                      onClick={() => onMarkNotificationRead(notification.id)}
                    >
                      <div className="notification-title">
                        {notification.title}
                      </div>
                      <div className="notification-message">
                        {notification.message}
                      </div>
                      <div className="notification-time">
                        {formatTime(notification.created_at)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div ref={userMenuRef} style={{ position: 'relative' }}>
          <button
            className="topbar-user"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="topbar-avatar">{getInitials(user.name)}</div>
            <div className="topbar-user-info">
              <div className="topbar-user-name">{user.name}</div>
              <div className="topbar-user-role">
                {formatRole(user.role)} | {user.department}
              </div>
            </div>
            <ChevronDown size={16} />
          </button>

          {showUserMenu && (
            <div
              className="notification-dropdown"
              style={{ width: '200px', right: 0 }}
            >
              <div style={{ padding: '8px' }}>
                <button
                  className="sidebar-nav-item"
                  style={{ width: '100%', color: '#374151' }}
                  onClick={onLogout}
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
