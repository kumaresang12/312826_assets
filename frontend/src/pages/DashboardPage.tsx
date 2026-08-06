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
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/reviews?status=pending')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats.pending_review}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value">{stats.approved_this_month}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Rejected This Month</div>
          <div className="stat-value">{stats.rejected_this_month}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/reviews?is_overdue=true')}>
          <div className="stat-label">Overdue Reviews</div>
          <div className="stat-value" style={{ color: stats.overdue_reviews > 0 ? 'var(--danger)' : 'inherit' }}>{stats.overdue_reviews}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Review Time</div>
          <div className="stat-value">{stats.average_review_time_hours.toFixed(1)}h</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Applications by Status</h3>
          {Object.entries(stats.applications_by_status).map(([status, count]) => (
            <div key={status} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span style={{ textTransform: 'capitalize' }}>{status.replace('_', ' ')}</span>
              <span style={{ fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Applications by Risk Tier</h3>
          {Object.entries(stats.applications_by_risk_tier).map(([tier, count]) => (
            <div key={tier} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span style={{ textTransform: 'capitalize' }}>{tier.replace('_', ' ')}</span>
              <span style={{ fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}