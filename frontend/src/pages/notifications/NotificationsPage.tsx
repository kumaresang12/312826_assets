import { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { notificationsApi } from '../../api-client';
import { useNotifications as useToastNotifications } from '../../contexts/NotificationContext';
import type { Notification, ApiError } from '../../types';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { showError, showSuccess } = useToastNotifications();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await notificationsApi.list({ page_size: 50 });
        setNotifications(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load notifications', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, [showError]);

  const markAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications(notifications.map(n => 
        n.id === id ? { ...n, is_read: true } : n
      ));
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to mark as read', error.detail);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      showSuccess('All notifications marked as read');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to mark all as read', error.detail);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'alert': return 'var(--color-danger-600)';
      case 'warning': return 'var(--color-warning-600)';
      case 'success': return 'var(--color-success-600)';
      default: return 'var(--color-primary-600)';
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unreadCount} unread notifications`}
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Notifications' }]}
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" onClick={markAllAsRead}>
              <CheckCheck size={16} />
              Mark All as Read
            </Button>
          )
        }
      />

      <Card>
        <CardBody>
          {loading ? (
            <Loading />
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={<Bell size={64} />}
              title="No notifications"
              description="You're all caught up!"
            />
          ) : (
            <div className="flex flex-col gap-2">
              {notifications.map(notification => (
                <div
                  key={notification.id}
                  className="flex items-start gap-4"
                  style={{
                    padding: 'var(--space-4)',
                    backgroundColor: notification.is_read ? 'var(--color-bg)' : 'var(--color-primary-50)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: `4px solid ${getTypeColor(notification.type)}`,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, marginBottom: 'var(--space-1)' }}>
                      {notification.title}
                    </div>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                      {notification.message}
                    </div>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-2)' }}>
                      {new Date(notification.created_at).toLocaleString()}
                    </div>
                  </div>
                  {!notification.is_read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markAsRead(notification.id)}
                    >
                      <Check size={16} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
