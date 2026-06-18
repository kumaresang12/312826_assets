import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [markingAllRead, setMarkingAllRead] = useState<boolean>(false);
  const [markingReadId, setMarkingReadId] = useState<string | null>(null);

  const fetchNotifications = async (status: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: NotificationListParams = {};
      if (status === 'unread') {
        params.is_read = false;
      } else if (status === 'read') {
        params.is_read = true;
      }
      const response = await get_notifications(params);
      setNotifications(response.items);
      setUnreadCount(response.unread_count);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(filterStatus);
  }, [filterStatus]);

  const handleFilterChange = (status: string) => {
    setFilterStatus(status);
  };

  const handleMarkRead = async (notification: NotificationResponse) => {
    if (notification.is_read) {
      if (notification.action_url) {
        navigate(notification.action_url);
      }
      return;
    }
    setMarkingReadId(notification.id);
    try {
      await mark_notification_read(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      if (notification.action_url) {
        navigate(notification.action_url);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingReadId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAllRead(true);
    try {
      await mark_all_notifications_read();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingAllRead(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getNotificationTypeLabel = (type?: string) => {
    switch (type) {
      case 'task_assigned':
        return 'Task';
      case 'task_completed':
        return 'Completed';
      case 'project_update':
        return 'Project';
      case 'agent_published':
        return 'Agent';
      case 'system':
        return 'System';
      default:
        return 'Notification';
    }
  };

  return (
    <Layout unreadCount={unreadCount} onNotificationClick={() => navigate('/notifications')}>
      <div className="page-content" style={{ padding: 'var(--space-6)', maxWidth: 800, margin: '0 auto' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>
              Notifications
            </h1>
            <p style={{ fontSize: 14, color: 'var(--color-primary)' }}>
              {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
          <button
            onClick={handleMarkAllRead}
            disabled={markingAllRead || unreadCount === 0}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              fontSize: 14,
              fontWeight: 500,
              color: unreadCount === 0 ? 'var(--color-muted)' : 'var(--color-accent)',
              background: 'var(--color-light)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              cursor: unreadCount === 0 ? 'not-allowed' : 'pointer',
              opacity: markingAllRead ? 0.6 : 1,
            }}
          >
            {markingAllRead ? 'Marking...' : 'Mark all as read'}
          </button>
        </div>

        <div className="filter-tabs" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
          {['all', 'unread', 'read'].map((status) => (
            <button
              key={status}
              onClick={() => handleFilterChange(status)}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                fontSize: 14,
                fontWeight: filterStatus === status ? 500 : 400,
                color: filterStatus === status ? 'var(--color-secondary)' : 'var(--color-primary)',
                background: filterStatus === status ? 'var(--color-accent)' : 'var(--color-light)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {status}
            </button>
          ))}
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 6,
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: 80,
                  borderRadius: 8,
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        )}

        {!isLoading && notifications.length === 0 && (
          <div
            className="empty-state"
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No notifications</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              {filterStatus === 'unread'
                ? "You're all caught up! No unread notifications."
                : filterStatus === 'read'
                ? 'No read notifications yet.'
                : 'You have no notifications at this time.'}
            </p>
          </div>
        )}

        {!isLoading && notifications.length > 0 && (
          <div className="notifications-list" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="notification-item"
                onClick={() => handleMarkRead(notification)}
                style={{
                  padding: 'var(--space-4)',
                  background: notification.is_read ? 'var(--color-secondary)' : 'rgba(70, 175, 184, 0.05)',
                  border: `1px solid ${notification.is_read ? 'var(--color-border)' : 'var(--color-warning)'}`,
                  borderRadius: 12,
                  cursor: 'pointer',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  opacity: markingReadId === notification.id ? 0.6 : 1,
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {!notification.is_read && (
                      <div
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: 'var(--color-warning)',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 500,
                        color: 'var(--color-primary)',
                        background: 'var(--color-light)',
                        padding: '2px var(--space-2)',
                        borderRadius: 4,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {getNotificationTypeLabel(notification.notification_type)}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--color-primary)' }}>
                    {formatDate(notification.created_at)}
                  </span>
                </div>
                <h3
                  style={{
                    fontSize: 15,
                    fontWeight: notification.is_read ? 400 : 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)',
                  }}
                >
                  {notification.title}
                </h3>
                <p style={{ fontSize: 14, color: 'var(--color-primary)', lineHeight: 1.5 }}>
                  {notification.message}
                </p>
                {notification.action_url && (
                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: 'var(--space-2)',
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--color-warning)',
                    }}
                  >
                    View details →
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}