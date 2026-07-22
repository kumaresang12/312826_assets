import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, ChevronDown, LogOut, User, Settings } from 'lucide-react';
import { getNotifications } from '../api-client';
import { Notification } from '../types';

export default function Header() {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Administrator',
      teacher: 'Teacher',
      student: 'Student',
      parent: 'Parent',
    };
    return labels[role] || role;
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
  };

  return (
    <header className="header">
      <div className="header-left">
        <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
          Welcome back, {user?.name?.split(' ')[0]}!
        </h2>
      </div>

      <div className="header-right">
        {/* Notifications */}
        <div className="dropdown">
          <button
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div className="dropdown-menu" style={{ minWidth: '320px', right: 0 }}>
              <div style={{ padding: 'var(--space-3)', borderBottom: '1px solid var(--color-border)' }}>
                <strong>Notifications</strong>
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  No notifications
                </div>
              ) : (
                <div style={{ maxHeight: '300px', overflow: 'auto' }}>
                  {notifications.slice(0, 5).map((notification) => (
                    <div
                      key={notification.id}
                      className="dropdown-item"
                      style={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        backgroundColor: notification.is_read ? 'transparent' : 'var(--color-primary-50)',
                      }}
                    >
                      <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                        {notification.title}
                      </div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                        {notification.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ padding: 'var(--space-2)', borderTop: '1px solid var(--color-border)' }}>
                <Link
                  to="/notifications"
                  className="dropdown-item"
                  style={{ justifyContent: 'center', color: 'var(--color-primary-600)' }}
                  onClick={() => setShowNotifications(false)}
                >
                  View all notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="dropdown">
          <div
            className="user-menu"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{getRoleLabel(user?.role || '')}</div>
            </div>
            <div className="user-avatar">{getInitials(user?.name || '')}</div>
            <ChevronDown size={16} style={{ color: 'var(--color-text-muted)' }} />
          </div>

          {showUserMenu && (
            <div className="dropdown-menu">
              <Link
                to="/profile"
                className="dropdown-item"
                onClick={() => setShowUserMenu(false)}
              >
                <User size={16} />
                <span>Profile</span>
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/settings"
                  className="dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Settings size={16} />
                  <span>Settings</span>
                </Link>
              )}
              <div className="dropdown-divider" />
              <button className="dropdown-item dropdown-item-danger" onClick={handleLogout}>
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
