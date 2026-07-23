import { useState, useEffect } from 'react';
import { Bell, CheckCircle, Check } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import type { Notification } from '../../types';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await apiClient.getNotifications();
        setNotifications(data);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await apiClient.markNotificationRead(id);
      setNotifications(notifications.map(n =>
        n.id === id ? { ...n, is_read: true } : n
      ));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.markAllNotificationsRead();
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading notifications...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Notifications' },
        ]}
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" icon={<CheckCircle size={16} />} onClick={handleMarkAllRead}>
              Mark All Read
            </Button>
          )
        }
      />

      {notifications.length === 0 ? (
        <Card>
          <div className="empty-state">
            <Bell size={48} style={{ color: 'var(--color-gray-300)', marginBottom: 'var(--space-4)' }} />
            <h3 className="empty-state-title">No Notifications</h3>
            <p className="empty-state-description">You're all caught up! Check back later for updates.</p>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {notifications.map(notification => (
            <Card
              key={notification.id}
              style={{
                background: notification.is_read ? 'var(--color-bg-primary)' : 'var(--color-primary-50)',
                borderLeft: notification.is_read ? 'none' : '4px solid var(--color-primary-500)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: notification.type === 'alert' ? 'var(--color-error-100)' :
                               notification.type === 'warning' ? 'var(--color-warning-100)' :
                               'var(--color-primary-100)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Bell size={18} style={{
                      color: notification.type === 'alert' ? 'var(--color-error-600)' :
                             notification.type === 'warning' ? 'var(--color-warning-600)' :
                             'var(--color-primary-600)',
                    }} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
                      <h4 style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-base)' }}>
                        {notification.title}
                      </h4>
                      <Badge variant={
                        notification.type === 'alert' ? 'danger' :
                        notification.type === 'warning' ? 'warning' : 'primary'
                      }>
                        {notification.type}
                      </Badge>
                    </div>
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-2)' }}>
                      {notification.message}
                    </p>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                      {new Date(notification.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
                {!notification.is_read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Check size={16} />}
                    onClick={() => handleMarkRead(notification.id)}
                    title="Mark as read"
                  />
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
