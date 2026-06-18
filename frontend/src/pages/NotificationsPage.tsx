import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse } from '../types';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<boolean>(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const fetchNotifications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_notifications({ unread_only: unreadOnly });
      setNotifications(response.items);
      setUnreadCount(response.unread_count);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [unreadOnly]);

  const handleMarkRead = async (notification: NotificationResponse) => {
    if (notification.is_read) {
      if (notification.link_url) {
        navigate(notification.link_url);
      }
      return;
    }
    setMarkingId(notification.id);
    try {
      await mark_notification_read(notification.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      if (notification.link_url) {
        navigate(notification.link_url);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await mark_all_notifications_read();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingAll(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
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

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return 'Task';
      case 'agent_published':
        return 'Agent';
      case 'project_update':
        return 'Project';
      case 'system':
        return 'System';
      default:
        return type;
    }
  };

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '800px', margin: '0 auto', marginTop: 'var(--topbar-height)' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-1)' }}>
              Notifications
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-primary)' }}>
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: '0.875rem', color: 'var(--color-primary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              Unread only
            </label>
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll || unreadCount === 0}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                fontSize: '0.875rem',
                fontWeight: 500,
                color: 'var(--color-secondary)',
                background: unreadCount === 0 ? 'var(--color-muted)' : 'var(--color-accent)',
                border: 'none',
                borderRadius: '8px',
                cursor: unreadCount === 0 ? 'not-allowed' : 'pointer',
                opacity: markingAll ? 0.7 : 1,
              }}
            >
              {markingAll ? 'Marking...' : 'Mark all read'}
            </button>
          </div>
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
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
                  height: '80px',
                  borderRadius: '8px',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No notifications</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              {unreadOnly ? 'No unread notifications. Try showing all notifications.' : 'You have no notifications yet.'}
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
                  display: 'flex',
                  gap: 'var(--space-4)',
                  padding: 'var(--space-4)',
                  background: notification.is_read ? 'var(--color-secondary)' : 'var(--color-light)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'background 0.15s, box-shadow 0.15s',
                  opacity: markingId === notification.id ? 0.7 : 1,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0px 2px 8px 0px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: notification.is_read ? 'transparent' : 'var(--color-warning)',
                    marginTop: 'var(--space-2)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)', marginBottom: 'var(--space-1)' }}>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        color: 'var(--color-secondary)',
                        background: 'var(--color-accent)',
                        padding: '2px var(--space-2)',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {getTypeLabel(notification.type)}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)', flexShrink: 0 }}>
                      {formatDate(notification.created_at)}
                    </span>
                  </div>
                  <h3
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: notification.is_read ? 400 : 500,
                      color: 'var(--color-accent)',
                      marginBottom: 'var(--space-1)',
                      lineHeight: 1.4,
                    }}
                  >
                    {notification.title}
                  </h3>
                  <p
                    style={{
                      fontSize: '0.875rem',
                      color: 'var(--color-primary)',
                      lineHeight: 1.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {notification.message}
                  </p>
                  {notification.link_url && (
                    <span
                      style={{
                        display: 'inline-block',
                        marginTop: 'var(--space-2)',
                        fontSize: '0.8125rem',
                        color: 'var(--color-warning)',
                        fontWeight: 500,
                      }}
                    >
                      View details →
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}