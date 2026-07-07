import { useState, useEffect } from 'react';
import { get_notifications, mark_notification_read } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { NotificationResponse, NotificationListParams } from '../types';
import { NOTIFICATION_PRIORITY_OPTIONS } from '../types';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({});
  const [markingRead, setMarkingRead] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: NotificationListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_notifications(params);
      setNotifications(response.notifications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    if (diffHours < 24) {
      return `${Math.floor(diffHours)} hours ago`;
    }
    return date.toLocaleDateString('en-IN');
  };

  const getPriorityBadge = (priority: string) => {
    const badgeClass = priority === 'HIGH' ? 'badge-error' : 
                      priority === 'MEDIUM' ? 'badge-info' : 'badge-gray';
    return <span className={`badge ${badgeClass}`}>{priority}</span>;
  };

  const handleMarkAsRead = async (notificationId: string) => {
    if (markingRead.has(notificationId)) return;

    try {
      setMarkingRead(prev => new Set(prev).add(notificationId));
      const updated = await mark_notification_read(notificationId);
      setNotifications(prev => prev.map(n => n.id === updated.id ? updated : n));
      setToast('Notification marked as read');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setMarkingRead(prev => {
        const next = new Set(prev);
        next.delete(notificationId);
        return next;
      });
    }
  };

  const handleMarkAllRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.is_read);
    if (unreadNotifications.length === 0) {
      setToast('No unread notifications');
      return;
    }

    try {
      await Promise.all(
        unreadNotifications.map(n => mark_notification_read(n.id))
      );
      setToast(`Marked ${unreadNotifications.length} notifications as read`);
      await loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<NotificationResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => getPriorityBadge(String(value))
    },
    { key: 'title', header: 'Title' },
    { key: 'message', header: 'Message' },
    {
      key: 'is_read',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value ? 'badge-gray' : 'badge-info'}`}>
          {value ? 'Read' : 'Unread'}
        </span>
      )
    }
  ];

  const unreadCount = notifications.filter(n => !n.is_read).length;

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Notifications
          {unreadCount > 0 && (
            <span className="badge badge-info ml-2">{unreadCount} unread</span>
          )}
        </h1>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button className="btn btn-primary" onClick={handleMarkAllRead}>
              Mark All Read
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="label">Read Status</label>
            <select
              className="select"
              value={filters.is_read === undefined ? '' : filters.is_read ? 'read' : 'unread'}
              onChange={(e) => {
                const value = e.target.value;
                setFilters(prev => ({
                  ...prev,
                  is_read: value === '' ? undefined : value === 'read'
                }));
              }}
            >
              <option value="">All</option>
              <option value="read">Read</option>
              <option value="unread">Unread</option>
            </select>
          </div>
          <div className="form-group">
            <label className="label">Priority</label>
            <select
              multiple
              className="select"
              value={filters.priority || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setFilters(prev => ({
                  ...prev,
                  priority: values.length > 0 ? values : undefined
                }));
              }}
            >
              {NOTIFICATION_PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="space-y-2">
          {notifications.length === 0 ? (
            <div className="empty">
              <div className="empty-title">No notifications found</div>
            </div>
          ) : (
            notifications.map(notification => (
              <div
                key={notification.id}
                className={`notification-item p-4 border border-gray-200 rounded cursor-pointer hover:bg-gray-50 ${
                  !notification.is_read ? 'notification-unread' : 'notification-read'
                }`}
                onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {getPriorityBadge(notification.priority)}
                      <span className="font-medium">{notification.title}</span>
                      <span className="text-sm text-gray-500">
                        {formatDate(notification.created_at)}
                      </span>
                    </div>
                    <div className="text-gray-700">{notification.message}</div>
                  </div>
                  <div className="ml-4">
                    {notification.is_read ? (
                      <span className="badge badge-gray">Read</span>
                    ) : markingRead.has(notification.id) ? (
                      <span className="badge badge-info">Marking...</span>
                    ) : (
                      <span className="badge badge-info">Unread</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}