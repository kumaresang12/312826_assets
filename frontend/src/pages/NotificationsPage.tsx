import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_notifications } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
import DataTable from '../components/DataTable';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_notifications(filters);
      setNotifications(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const columns = [
    { key: 'id' as keyof NotificationResponse, header: 'ID' },
    { key: 'customer_id' as keyof NotificationResponse, header: 'Customer ID' },
    { key: 'subject' as keyof NotificationResponse, header: 'Subject' },
    { key: 'status' as keyof NotificationResponse, header: 'Status' },
    { key: 'is_read' as keyof NotificationResponse, header: 'Read', render: (v: unknown) => v ? 'Yes' : 'No' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Notifications</h1>
      </div>
      <div className="filters">
        <input placeholder="Customer ID" value={filters.customer_id || ''} onChange={e => setFilters({ ...filters, customer_id: e.target.value })} />
        <select value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={e => setFilters({ ...filters, is_read: e.target.value === '' ? undefined : e.target.value === 'true' })}>
          <option value="">All</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </div>
      {notifications.length === 0 ? <p>No notifications found.</p> : (
        <DataTable data={notifications} columns={columns} onRowClick={(n) => navigate(`/notifications/${n.id}`)} />
      )}
    </div>
  );
}