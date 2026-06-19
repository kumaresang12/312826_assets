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
  const [filter, setFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState<boolean>(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const fetchNotifications = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { is_read?: boolean; page: number; page_size: number } = {
        page: currentPage,
        page_size: 20
      };
      if (filter === 'unread') params.is_read = false;
      if (filter === 'read') params.is_read = true;
      const res = await get_notifications(params);
      setNotifications(res.items);
      setUnreadCount(res.unread_count);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [filter, currentPage]);

  const handleMarkRead = async (notification: NotificationResponse) => {
    if (notification.is_read) {
      if (notification.action_url) {
        navigate(notification.action_url);
      }
      return;
    }
    setMarkingId(notification.id);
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
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleFilterChange = (value: string) => {
    setFilter(value);
    setCurrentPage(1);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'task': return '📋';
      case 'agent': return '🤖';
      case 'system': return '⚙️';
      default: return '🔔';
    }
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <h1 style={{
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 600,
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
          <button
            onClick={handleMarkAllRead}
            disabled={markingAll || unreadCount === 0}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: unreadCount > 0 ? 'var(--color-accent)' : 'var(--color-muted)',
              color: unreadCount > 0 ? 'var(--color-secondary)' : 'var(--color-primary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 500,
              cursor: unreadCount > 0 ? 'pointer' : 'not-allowed',
              opacity: markingAll ? 0.7 : 1
            }}
          >
            {markingAll ? 'Marking...' : 'Mark all as read'}
          </button>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)'
        }}>
          <label style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-primary)'
          }}>Status:</label>
          <select
            value={filter}
            onChange={(e) => handleFilterChange(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-sm)',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer',
              minWidth: '120px'
            }}
          >
            <option value="all">All</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
          </select>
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
              You're all caught up! New notifications will appear here.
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
                className={`notification-item ${!notification.is_read ? 'unread' : ''}`}
                onClick={() => handleMarkRead(notification)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-4)',
                  background: notification.is_read ? 'var(--color-secondary)' : 'var(--color-light)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  opacity: markingId === notification.id ? 0.7 : 1,
                  transition: 'background 0.2s ease'
                }}
              >
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--color-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  flexShrink: 0
                }}>
                  {getTypeIcon(notification.type)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 'var(--space-1)'
                  }}>
                    <h3 style={{
                      fontSize: 'var(--font-size-base)',
                      fontWeight: notification.is_read ? 400 : 600,
                      color: 'var(--color-accent)',
                      margin: 0
                    }}>{notification.title}</h3>
                    <span style={{
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-primary)',
                      flexShrink: 0,
                      marginLeft: 'var(--space-2)'
                    }}>{formatDate(notification.created_at)}</span>
                  </div>
                  <p style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-primary)',
                    margin: 0,
                    lineHeight: 1.4
                  }}>{notification.message}</p>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    marginTop: 'var(--space-2)'
                  }}>
                    <span style={{
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-secondary)',
                      background: notification.type === 'task' ? 'var(--color-warning)' :
                        notification.type === 'agent' ? 'var(--color-info)' : 'var(--color-primary)',
                      padding: '2px var(--space-2)',
                      borderRadius: 'var(--radius-sm)',
                      textTransform: 'capitalize'
                    }}>{notification.type}</span>
                    {!notification.is_read && (
                      <span style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--color-warning)'
                      }} />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-6)'
          }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                color: currentPage === 1 ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)'
              }}
            >Previous</button>
            <span style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-primary)',
              padding: '0 var(--space-2)'
            }}>Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-secondary)',
                color: currentPage === totalPages ? 'var(--color-muted)' : 'var(--color-accent)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)'
              }}
            >Next</button>
          </div>
        )}
      </div>
    </Layout>
  );
}