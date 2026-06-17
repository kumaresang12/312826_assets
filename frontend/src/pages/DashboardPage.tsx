import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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
  if (error) return <div className="toast error">{error}</div>;
  if (!stats) return null;

  const statCards = [
    { label: 'Total Students', value: stats.total_students, onClick: () => navigate('/students') },
    { label: 'Pending', value: stats.pending_students, onClick: () => navigate('/students?status=pending') },
    { label: 'In Progress', value: stats.in_progress_students, onClick: () => navigate('/students?status=in_progress') },
    { label: 'Completed', value: stats.completed_students, onClick: () => navigate('/students?status=completed') },
    { label: 'Pending Documents', value: stats.pending_documents, onClick: () => navigate('/documents?verification_status=pending') },
    { label: 'Awaiting Verification', value: stats.documents_awaiting_verification, onClick: () => navigate('/documents?verification_status=pending') },
    { label: 'Avg Completion Rate', value: `${stats.average_completion_rate.toFixed(1)}%`, onClick: undefined }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map((card, idx) => (
          <div
            key={idx}
            className="card stat-card"
            onClick={card.onClick}
            style={{ cursor: card.onClick ? 'pointer' : 'default' }}
          >
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}