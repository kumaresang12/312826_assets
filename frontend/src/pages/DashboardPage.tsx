import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  const statCards = [
    { label: 'Total Users', value: stats.total_users, onClick: () => navigate('/users') },
    { label: 'Active Users', value: stats.active_users, onClick: () => navigate('/users?status=active') },
    { label: 'Pending Users', value: stats.pending_users, onClick: () => navigate('/users?status=pending') },
    { label: 'Total Documents', value: stats.total_documents, onClick: () => navigate('/documents') },
    { label: 'Pending Review', value: stats.documents_pending_review, onClick: () => navigate('/documents?status=pending_review') },
    { label: 'Approved', value: stats.documents_approved, onClick: () => navigate('/documents?status=approved') },
    { label: 'Rejected', value: stats.documents_rejected, onClick: () => navigate('/documents?status=rejected') },
    { label: 'Unread Notifications', value: stats.unread_notifications, onClick: () => navigate('/notifications?is_read=false') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map((card) => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}