import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle, AlertTriangle, Info, Check } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../api-client';
import { Notification } from '../../types';
import { useNotification } from '../../context/NotificationContext';

export function NotificationsPage() {
  const { showNotification } = useNotification();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    setIsLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch (error) {
      showNotification('Failed to load notifications', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      showNotification('Failed to mark as read', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showNotification('All notifications marked as read', 'success');
    } catch (error) {
      showNotification('Failed to mark all as read', 'error');
    }
  };

  const filteredNotifications = notifications.filter((n) =>
    filter === 'all' ? true : !n.is_read
  );

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'alert':
        return <AlertTriangle size={20} color="var(--color-error-500)" />;
      case 'warning':
        return <AlertTriangle size={20} color="var(--color-warning-500)" />;
      default:
        return <Info size={20} color="var(--color-primary-500)" />;
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary" onClick={handleMarkAllRead}>
            <Check size={16} />
            Mark All Read
          </button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex gap-2">
            <button
              className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('unread')}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {filteredNotifications.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <Bell size={48} style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-4)' }} />
              <p>No notifications</p>
            </div>
          ) : (
            <div className="notification-list">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-list-item ${!notification.is_read ? 'unread' : ''}`}
                  onClick={() => !notification.is_read && handleMarkRead(notification.id)}
                >
                  <div className="notification-icon">{getIcon(notification.type)}</div>
                  <div className="notification-content">
                    <div className="notification-header">
                      <div className="notification-title-row">
                        <span className="notification-title">{notification.title}</span>
                        {!notification.is_read && (
                          <span className="unread-dot" />
                        )}
                      </div>
                      <span className="notification-time">
                        {new Date(notification.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="notification-message">{notification.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
