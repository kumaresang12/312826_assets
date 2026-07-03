import { useState, useEffect } from 'react';
import { get_notifications, mark_notification_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({});
  const [unreadCount, setUnreadCount] = useState(0);

  const loadData = async (params: NotificationListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_notifications(params);
      setNotifications(response.notifications);
      setUnreadCount(response.unread_count);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof NotificationListParams, value: boolean | string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const handleMarkRead = async (id: string) => {
    try {
      const updatedNotification = await mark_notification_read(id);
      setNotifications(prev => prev.map(notif => 
        notif.id === id ? updatedNotification : notif
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
      setToast('Notification marked as read');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      for (const notification of unreadNotifications) {
        await mark_notification_read(notification.id);
      }
      setNotifications(prev => prev.map(notif => ({ ...notif, is_read: true })));
      setUnreadCount(0);
      setToast('All notifications marked as read');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'application_status': return 'badge-blue';
      case 'new_job': return 'badge-green';
      case 'profile_update': return 'badge-yellow';
      case 'system': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  if (loading) return <div className="loading">Loading notifications...</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">
              Stay updated with important messages {unreadCount > 0 && `(${unreadCount} unread)`}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              className="btn btn-secondary"
              onClick={handleMarkAllRead}
            >
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Unread Only</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={filters.unread_only || false}
                  onChange={(e) => handleFilterChange('unread_only', e.target.checked)}
                />
                Show unread only
              </label>
            </div>
            <div className="filter-group">
              <label className="filter-label">Notification Type</label>
              <select
                className="select"
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All Types</option>
                {NOTIFICATION_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Your Notifications
          </h2>
        </div>
        <div className="card-content" style={{ padding: 0 }}>
          {notifications.length === 0 ? (
            <div className="empty-state">
              <p>No notifications found</p>
            </div>
          ) : (
            <div>
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                  onClick={() => !notification.is_read && handleMarkRead(notification.id)}
                >
                  <div className="notification-title">
                    {notification.title}
                  </div>
                  <div className="notification-message">
                    {notification.message}
                  </div>
                  <div className="notification-meta">
                    <div>
                      <span className={`badge ${getTypeColor(notification.type)}`}>
                        {notification.type}
                      </span>
                    </div>
                    <div>
                      {new Date(notification.created_at).toLocaleDateString()} •{' '}
                      {notification.is_read ? 'Read' : 'Unread'}
                    </div>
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