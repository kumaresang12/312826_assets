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
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      pending_approval: 'pill-orange', approved: 'pill-green', rejected: 'pill-red'
    };
    return map[status] || 'pill-gray';
  };

  const getRiskPillClass = (tier: string) => {
    const map: Record<string, string> = {
      low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', very_high: 'pill-red'
    };
    return map[tier] || 'pill-gray';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>
          + New Application
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/reviews?status=pending')}>
          <div className="stat-value">{stats.pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.approved_today}</div>
          <div className="stat-label">Approved Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.rejected_today}</div>
          <div className="stat-label">Rejected Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_processing_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Processing Time</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/reviews?status=pending')}>
          <div className="stat-value" style={{ color: stats.sla_breach_count > 0 ? 'var(--color-danger)' : undefined }}>
            {stats.sla_breach_count}
          </div>
          <div className="stat-label">SLA Breaches</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Applications by Status</div>
          <div className="card-body">
            {stats.applications_by_status.map(item => (
              <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span className={`pill ${getStatusPillClass(item.status)}`}>{item.status.replace('_', ' ')}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Applications by Risk Tier</div>
          <div className="card-body">
            {stats.applications_by_risk_tier.map(item => (
              <div key={item.risk_tier} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span className={`pill ${getRiskPillClass(item.risk_tier)}`}>{item.risk_tier.replace('_', ' ')}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}