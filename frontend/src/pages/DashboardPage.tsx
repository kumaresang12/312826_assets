import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  const statCards = [
    { label: 'Total Applications', value: stats.total_applications, status: undefined },
    { label: 'Draft', value: stats.draft_count, status: 'DRAFT' },
    { label: 'Submitted', value: stats.submitted_count, status: 'SUBMITTED' },
    { label: 'Pending Review', value: stats.pending_review_count, status: 'PENDING_REVIEW' },
    { label: 'Approved', value: stats.approved_count, status: 'APPROVED' },
    { label: 'Rejected', value: stats.rejected_count, status: 'REJECTED' }
  ];
  const handleStatClick = (status?: string) => {
    if (status) {
      navigate(`/applications?status=${status}`);
    } else {
      navigate('/applications');
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications')}>
          View All Applications
        </button>
      </div>
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={() => handleStatClick(card.status)}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Quick Stats</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <div className="stat-label">Applications This Week</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{stats.applications_this_week}</div>
          </div>
          <div>
            <div className="stat-label">Applications This Month</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{stats.applications_this_month}</div>
          </div>
        </div>
      </div>
    </div>
  );
}