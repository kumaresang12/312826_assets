import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, User, LogOut, Settings, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { logout as apiLogout, getNotifications } from '../api-client';
import { Notification } from '../types';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadNotifications() {
      try {
        const data = await getNotifications();
        setNotifications(data);
      } catch {
        // Ignore errors
      }
    }
    loadNotifications();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch {
      // Ignore errors
    }
    logout();
    navigate('/login');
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

  const formatRole = (role: string) => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  return (
    <header className="header">
      <div className="header-left">
        {/* Breadcrumb or page title can go here */}
      </div>

      <div className="header-right">
        {/* Notifications */}
        <div className="notification-badge" ref={notifRef}>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div
              className="user-dropdown"
              style={{ right: 0, minWidth: 320 }}
            >
              <div
                style={{
                  padding: 'var(--space-3) var(--space-4)',
                  borderBottom: '1px solid var(--color-border-light)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}
              >
                Notifications
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  No notifications
                </div>
              ) : (
                <>
                  {notifications.slice(0, 5).map((notif) => (
                    <div
                      key={notif.id}
                      className={`notification-item ${!notif.is_read ? 'unread' : ''}`}
                    >
                      <div className="notification-title">{notif.title}</div>
                      <div className="notification-message">{notif.message}</div>
                      <div className="notification-time">
                        {new Date(notif.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                  <Link
                    to="/notifications"
                    className="user-dropdown-item"
                    style={{ justifyContent: 'center', color: 'var(--color-primary-600)' }}
                    onClick={() => setShowNotifications(false)}
                  >
                    View all notifications
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="user-menu" ref={userMenuRef}>
          <div
            className="user-menu-trigger"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="user-avatar">{user ? getInitials(user.name) : 'U'}</div>
            <div className="user-info">
              <div className="user-name">{user?.name || 'User'}</div>
              <div className="user-role">{user ? formatRole(user.role) : ''}</div>
            </div>
            <ChevronDown size={16} />
          </div>

          {showUserMenu && (
            <div className="user-dropdown">
              <Link
                to="/profile"
                className="user-dropdown-item"
                onClick={() => setShowUserMenu(false)}
              >
                <User size={16} />
                <span>Profile</span>
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/settings"
                  className="user-dropdown-item"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Settings size={16} />
                  <span>Settings</span>
                </Link>
              )}
              <div className="user-dropdown-divider" />
              <button className="user-dropdown-item" onClick={handleLogout}>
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
