import { useEffect, useState } from 'react';
import { get_notifications, mark_notification_read } from '../api-client';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';
import type { NotificationListResponse, NotificationResponse, NotificationListParams, NotificationType } from '../types';

export default function NotificationsPage() {
  const [data, setData] = useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [filters, setFilters] = useState<NotificationListParams>({
    page: 1,
    page_size: 20,
    unread_only: false
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const response = await get_notifications(filters);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateFilters = (newFilters: Partial<NotificationListParams>) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handleNotificationClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
        setData(prev => prev ? {
          ...prev,
          items: prev.items.map(item => 
            item.id === notification.id ? { ...item, is_read: true } : item
          ),
          unread_count: Math.max(0, prev.unread_count - 1)
        } : null);
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (!data) return;
    
    const unreadNotifications = data.items.filter(n => !n.is_read);
    if (unreadNotifications.length === 0) return;

    try {
      await Promise.all(
        unreadNotifications.map(n => mark_notification_read(n.id))
      );
      
      setData(prev => prev ? {
        ...prev,
        items: prev.items.map(item => ({ ...item, is_read: true })),
        unread_count: 0
      } : null);
      
      setToast('All notifications marked as read');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-subtitle">
          Stay updated on your document status
          {data && data.unread_count > 0 && (
            <span> ({data.unread_count} unread)</span>
          )}
        </p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <div className="checkbox-item">
            <input
              type="checkbox"
              className="checkbox"
              checked={filters.unread_only || false}
              onChange={(e) => updateFilters({ unread_only: e.target.checked })}
            />
            <label>Show unread only</label>
          </div>
        </div>

        {data && data.unread_count > 0 && (
          <button
            className="btn btn-secondary"
            onClick={handleMarkAllRead}
          >
            Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading notifications...</p>
        </div>
      ) : error ? (
        <div className="card">
          <div className="card-content">
            <p className="form-error">Error: {error}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="card">
            {data && data.items.length > 0 ? (
              data.items.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <h3 className="notification-title">{notification.title}</h3>
                  <p className="notification-message">{notification.message}</p>
                  <div className="notification-meta">
                    <span className={`status-badge priority-${notification.type === 'system_alert' ? 'urgent' : 'normal'}`}>
                      {notification.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                    <span>{new Date(notification.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <div className="empty-icon">🔔</div>
                <p>No notifications found</p>
              </div>
            )}
          </div>

          {data && data.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">
                Page {data.page} of {data.total_pages} ({data.total} total)
              </span>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(data.page - 1)}
                disabled={data.page <= 1}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handlePageChange(data.page + 1)}
                disabled={data.page >= data.total_pages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}