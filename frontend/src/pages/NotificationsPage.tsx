import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { Notification, NotificationsListParams, NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_STATUS_OPTIONS, NOTIFICATION_CHANNEL_OPTIONS } from '../types';
import { get_notifications } from '../api-client';

function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationsListParams>({});

  useEffect(() => {
    loadNotifications();
  }, [filters]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const response = await get_notifications(filters);
      setNotifications(response.notifications);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<Notification>[] = [
    {
      key: 'type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (value) => <span className="status-pill">{String(value)}</span>
    },
    { key: 'recipient', header: 'Recipient' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'sent_at',
      header: 'Sent At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Not sent'
    },
    {
      key: 'delivered_at',
      header: 'Delivered At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Not delivered'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-subtitle">Monitor notification delivery status and history</p>
      </div>

      {error && (
        <div className="error-message">
          Error loading notifications: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Notification History</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, type: (e.target.value || undefined) as any }))}
              >
                <option value="">All Types</option>
                {NOTIFICATION_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value || undefined) as any }))}
              >
                <option value="">All Status</option>
                {NOTIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Channel</label>
              <select
                value={filters.channel || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, channel: (e.target.value || undefined) as any }))}
              >
                <option value="">All Channels</option>
                {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Student ID</label>
              <input
                type="text"
                placeholder="Search by student ID..."
                value={filters.student_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
              />
            </div>
          </div>

          <DataTable
            data={notifications}
            columns={columns}
            loading={loading}
            emptyMessage="No notifications found"
          />
        </div>
      </div>
    </div>
  );
}

export default NotificationsPage;