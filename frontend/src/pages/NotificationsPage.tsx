import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListResponse } from '../types';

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
      const response: NotificationListResponse = await get_notifications({ unread_only: unreadOnly || undefined });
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
      if (notification.link) {
        navigate(notification.link);
      }
      return;
    }
    setMarkingRead(notification.id);
    try {
      await mark_notification_read(notification.id);
      setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      if (notification.link) {
        navigate(notification.link);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingRead(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAllRead(true);
    setError(null);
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

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUnreadOnly(e.target.checked);
  };

  const formatTime = (dateString: string): string => {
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

  const getTypeLabel = (type: string): string => {
    switch (type) {
      case 'task_assigned': return 'Task';
      case 'agent_published': return 'Agent';
      case 'chat_message': return 'Chat';
      case 'system': return 'System';
      default: return type;
    }
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <h1 style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 'var(--font-weight-semibold)',
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-1)'
            }}>Notifications</h1>
            {unreadCount > 0 && (
              <p style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-primary)'
              }}>{unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</p>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-primary)',
              cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={handleFilterChange}
                style={{ cursor: 'pointer' }}
              />
              Unread Only
            </label>
            <button
              onClick={handleMarkAllRead}
              disabled={markingAllRead || unreadCount === 0}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-secondary)',
                background: unreadCount === 0 ? 'var(--color-muted)' : 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: unreadCount === 0 ? 'not-allowed' : 'pointer',
                opacity: markingAllRead ? 0.7 : 1
              }}
            >
              {markingAllRead ? 'Marking…' : 'Mark all as read'}
            </button>
          </div>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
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
                borderRadius: '4px',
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
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No notifications</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              {unreadOnly ? 'No unread notifications. Try disabling the filter.' : 'You\'re all caught up!'}
            </p>
          </div>
        )}
        {!isLoading && notifications.length > 0 && (
          <div className="notifications-list" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)'
          }}>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="notification-item"
                onClick={() => handleMarkRead(notification)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 'var(--space-4)',
                  padding: 'var(--space-4)',
                  background: notification.is_read ? 'var(--color-secondary)' : 'var(--color-light)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                  cursor: 'pointer',
                  opacity: markingRead === notification.id ? 0.7 : 1,
                  transition: 'background 0.2s ease'
                }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-full)',
                  background: notification.is_read ? 'var(--color-muted)' : 'var(--color-warning)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <span style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 'var(--font-weight-medium)',
                    color: notification.is_read ? 'var(--color-primary)' : 'var(--color-secondary)'
                  }}>
                    {getTypeLabel(notification.type).charAt(0)}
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
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--color-warning)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {getTypeLabel(notification.type)}
                    </span>
                    {!notification.is_read && (
                      <span style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--color-warning)'
                      }} />
                    )}
                  </div>
                  <h3 style={{
                    fontSize: 'var(--font-size-md)',
                    fontWeight: notification.is_read ? 'var(--font-weight-regular)' : 'var(--font-weight-medium)',
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)',
                    lineHeight: 'var(--line-height-relaxed)'
                  }}>
                    {notification.title}
                  </h3>
                  {notification.message && (
                    <p style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-primary)',
                      lineHeight: 'var(--line-height-normal)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {notification.message}
                    </p>
                  )}
                </div>
                <div style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--color-primary)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}>
                  {formatTime(notification.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}