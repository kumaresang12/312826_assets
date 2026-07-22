/**
 * Main Layout Component
 * Provides sidebar navigation, topbar, and main content area
 */

import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Ticket,
  LayoutDashboard,
  Plus,
  List,
  FolderOpen,
  BarChart3,
  Settings,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  X,
} from 'lucide-react';
import type { User, Notification } from '../types';
import { getNotifications, markNotificationRead } from '../api-client';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ user, onLogout, children }: LayoutProps) {
  const location = useLocation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const notificationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadNotifications();
  }, [user.id]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    }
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
      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const navItems = [
    { 
      path: '/dashboard', 
      label: 'Dashboard', 
      icon: LayoutDashboard,
      roles: ['agent', 'admin']
    },
    { 
      path: '/requests/new', 
      label: 'New Request', 
      icon: Plus,
      roles: ['employee', 'agent', 'admin']
    },
    { 
      path: '/requests', 
      label: 'All Requests', 
      icon: List,
      roles: ['agent', 'admin']
    },
    { 
      path: '/my-requests', 
      label: 'My Requests', 
      icon: FolderOpen,
      roles: ['employee']
    },
    { 
      path: '/reports', 
      label: 'Reports', 
      icon: BarChart3,
      roles: ['admin']
    },
    { 
      path: '/settings', 
      label: 'Settings', 
      icon: Settings,
      roles: ['admin']
    },
  ];

  const visibleNavItems = navItems.filter(item => item.roles.includes(user.role));

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link to={user.role === 'employee' ? '/my-requests' : '/dashboard'} className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Ticket size={20} />
            </div>
            Service Desk
          </Link>
        </div>
        <nav className="sidebar-nav">
          {visibleNavItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
              (item.path === '/requests' && location.pathname.startsWith('/requests/') && !location.pathname.includes('/new'));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon className="nav-item-icon" size={20} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main wrapper */}
      <div className="main-wrapper">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar-search">
            <Search size={18} style={{ color: 'var(--color-text-muted)', flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Search requests by ID, title, or requester..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="topbar-actions">
            {/* Notifications */}
            <div ref={notificationRef} style={{ position: 'relative' }}>
              <button
                className="topbar-icon-btn"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="notification-badge">{unreadCount}</span>
                )}
              </button>

              {showNotifications && (
                <div className="notifications-dropdown">
                  <div className="notifications-header">
                    <span className="notifications-title">Notifications</span>
                    <button
                      className="modal-close"
                      onClick={() => setShowNotifications(false)}
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="notifications-list">
                    {notifications.length === 0 ? (
                      <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                        No notifications
                      </div>
                    ) : (
                      notifications.map(notification => (
                        <div
                          key={notification.id}
                          className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                          onClick={() => handleMarkRead(notification.id)}
                        >
                          <div className="notification-icon">
                            <Bell size={18} />
                          </div>
                          <div className="notification-content">
                            <div className="notification-title">{notification.title}</div>
                            <div className="notification-message">{notification.message}</div>
                            <div className="notification-time">{formatTimeAgo(notification.created_at)}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <div
                className="user-menu"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <div className="user-avatar">
                  {getInitials(user.name)}
                </div>
                <div className="user-info">
                  <span className="user-name">{user.name}</span>
                  <span className="user-role">{user.role}</span>
                </div>
                <ChevronDown size={16} style={{ color: 'var(--color-text-muted)' }} />
              </div>

              {showUserMenu && (
                <div className="dropdown-menu">
                  <div
                    className="dropdown-item danger"
                    onClick={onLogout}
                  >
                    <LogOut size={16} />
                    Sign Out
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
