import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_member, get_borrowings, get_notifications } from '../api-client';
import type { MemberResponse, BorrowingListResponse, NotificationListResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [member, setMember] = useState<MemberResponse | null>(null);
  const [borrowings, setBorrowings] = useState<BorrowingListResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [memberData, borrowData, notifData] = await Promise.all([
          get_current_member(),
          get_borrowings({ status: 'active', page_size: 5 }),
          get_notifications({ is_read: false, page_size: 5 })
        ]);
        setMember(memberData);
        setBorrowings(borrowData);
        setNotifications(notifData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="toast toast-error" style={{ position: 'static' }}>{error}</div>;
  const activeBorrowings = borrowings?.items.filter(b => b.status === 'active').length || 0;
  const overdueBorrowings = borrowings?.items.filter(b => b.status === 'overdue').length || 0;
  const unreadNotifications = notifications?.unread_count || 0;
  return (
    <div>
      <h1 className="page-title">Welcome back, {member?.first_name}!</h1>
      <div className="card-grid">
        <div className="card">
          <div className="card-title">Active Borrowings</div>
          <div className="card-value">{activeBorrowings}</div>
        </div>
        <div className="card">
          <div className="card-title">Overdue Items</div>
          <div className="card-value" style={{ color: overdueBorrowings > 0 ? 'var(--color-danger)' : 'inherit' }}>
            {overdueBorrowings}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Unread Notifications</div>
          <div className="card-value">{unreadNotifications}</div>
        </div>
        <div className="card">
          <div className="card-title">Membership Status</div>
          <div className="card-value">
            <span className={`pill ${member?.membership_status === 'active' ? 'pill-green' : member?.membership_status === 'suspended' ? 'pill-yellow' : 'pill-red'}`}>
              {member?.membership_status}
            </span>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 className="section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>Recent Borrowings</h3>
            <button className="btn btn-link btn-sm" onClick={() => navigate('/borrowings')}>View All</button>
          </div>
          {borrowings?.items.length === 0 ? (
            <div className="empty-state">No active borrowings</div>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {borrowings?.items.slice(0, 5).map(b => (
                <li key={b.id} style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div style={{ fontWeight: 500 }}>{b.book_title}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                    Due: {new Date(b.due_date).toLocaleDateString()}
                    <span className={`pill ${b.status === 'active' ? 'pill-blue' : b.status === 'overdue' ? 'pill-red' : 'pill-gray'}`} style={{ marginLeft: '0.5rem' }}>
                      {b.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 className="section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>Recent Notifications</h3>
            <button className="btn btn-link btn-sm" onClick={() => navigate('/notifications')}>View All</button>
          </div>
          {notifications?.items.length === 0 ? (
            <div className="empty-state">No unread notifications</div>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {notifications?.items.slice(0, 5).map(n => (
                <li key={n.id} style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div style={{ fontWeight: 500 }}>{n.title}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{n.message}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}