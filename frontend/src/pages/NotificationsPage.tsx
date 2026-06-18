import React, { useState, useEffect } from 'react';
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
  const [markingAllRead, setMarkingAllRead] = useState<boolean>(false);
  const [markingRead, setMarkingRead] = useState<string | null>(null);

  const fetchNotifications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_notifications({ unread_only: unreadOnly || undefined });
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
      if (notification.action_url) {
        navigate(notification.action_url);
      }
      return;
    }
    setMarkingRead(notification.id);
    try {
      await mark_notification_read(notification.id);
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      if (notification.action_url) {
        navigate(notification.action_url);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingRead(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAllRead(true);
    try {
      await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingAllRead(false);
    }
  };

  const handleFilterToggle = () => {
    setUnreadOnly(prev => !prev);
  };

  const getNotificationTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      task_assigned: 'Task Assigned',
      task_completed: 'Task Completed',
      project_update: 'Project Update',
      agent_published: 'Agent Published',
      mention: 'Mention',
      system: 'System'
    };
    return labels[type] || type;
  };

  const formatDate = (dateString: string): string => {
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

  return (
    <Layout>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <h1 style={{ 
              fontSize: 'var(--font-heading-lg)', 
              fontWeight: 600, 
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-1)'
            }}>
              Notifications
            </h1>
            <p style={{ 
              fontSize: 'var(--font-caption)', 
              color: 'var(--color-primary)' 
            }}>
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={handleMarkAllRead}
            disabled={markingAllRead || unreadCount === 0}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: unreadCount === 0 ? 'var(--color-light)' : 'var(--color-accent)',
              color: unreadCount === 0 ? 'var(--color-primary)' : 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              fontWeight: 500,
              cursor: unreadCount === 0 ? 'not-allowed' : 'pointer',
              opacity: markingAllRead ? 0.7 : 1
            }}
          >
            {markingAllRead ? 'Marking...' : 'Mark all as read'}
          </button>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-light)',
          borderRadius: 'var(--radius-sm)'
        }}>
          <label style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            fontSize: 'var(--font-caption)',
            color: 'var(--color-accent)',
            cursor: 'pointer'
          }}>
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={handleFilterToggle}
              style={{
                width: 16,
                height: 16,
                accentColor: 'var(--color-warning)',
                cursor: 'pointer'
              }}
            />
            Unread only
          </label>
        </div>

        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: 'var(--radius-sm)',
            color: '#DC2626',
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '72px',
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}

        {!isLoading && notifications.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>
              No notifications
            </p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              {unreadOnly 
                ? 'You have no unread notifications. Try removing the filter to see all.'
                : 'You\'re all caught up! Check back later for new updates.'}
            </p>
          </div>
        )}

        {!isLoading && notifications.length > 0 && (
          <div className="notifications-list" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)'
          }}>
            {notifications.map(notification => (
              <div
                key={notification.id}
                className="notification-item"
                onClick={() => handleMarkRead(notification)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 'var(--space-4)',
                  padding: 'var(--space-4)',
                  background: notification.is_read ? 'var(--color-secondary)' : 'rgba(70, 175, 184, 0.05)',
                  border: `1px solid ${notification.is_read ? 'var(--color-border)' : 'var(--color-warning)'}`,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  opacity: markingRead === notification.id ? 0.7 : 1,
                  transition: 'background 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 'var(--radius-full)',
                  background: notification.is_read ? 'var(--color-light)' : 'linear-gradient(160deg, #64C4BC 0%, #C09559 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <span style={{
                    fontSize: 'var(--font-body)',
                    fontWeight: 600,
                    color: notification.is_read ? 'var(--color-primary)' : 'var(--color-secondary)'
                  }}>
                    {notification.type.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    <span style={{
                      fontSize: 'var(--font-overline)',
                      fontWeight: 500,
                      color: 'var(--color-warning)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {getNotificationTypeLabel(notification.type)}
                    </span>
                    {!notification.is_read && (
                      <span style={{
                        width: 8,
                        height: 8,
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--color-warning)'
                      }} />
                    )}
                  </div>
                  <h3 style={{
                    fontSize: 'var(--font-body)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    {notification.title}
                  </h3>
                  {notification.message && (
                    <p style={{
                      fontSize: 'var(--font-caption)',
                      color: 'var(--color-primary)',
                      marginBottom: 'var(--space-2)',
                      lineHeight: 1.4
                    }}>
                      {notification.message}
                    </p>
                  )}
                  <span style={{
                    fontSize: 'var(--font-overline)',
                    color: 'var(--color-primary)'
                  }}>
                    {formatDate(notification.created_at)}
                  </span>
                </div>
                {notification.action_url && (
                  <div style={{
                    fontSize: 'var(--font-caption)',
                    color: 'var(--color-warning)',
                    fontWeight: 500,
                    whiteSpace: 'nowrap'
                  }}>
                    View →
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </Layout>
  );
}