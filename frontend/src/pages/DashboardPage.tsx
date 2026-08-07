import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">Total Leads</div>
          <div className="stat-value">{summary.total_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?status=new')}>
          <div className="stat-label">New Today</div>
          <div className="stat-value">{summary.new_leads_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=pending')}>
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{summary.pending_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=overdue')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">SLA Breached</div>
          <div className="stat-value danger">{summary.sla_breached_leads}</div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Leads by Status</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {Object.entries(summary.leads_by_status).map(([status, count]) => (
            <div key={status} style={{ minWidth: '120px' }}>
              <span className={`pill pill-${status}`}>{status}</span>
              <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3 className="section-title">Leads by Product Category</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
          {Object.entries(summary.leads_by_product).map(([product, count]) => (
            <div key={product} style={{ minWidth: '150px' }}>
              <span style={{ fontSize: '0.875rem' }}>{product.replace(/_/g, ' ')}</span>
              <span style={{ marginLeft: '0.5rem', fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="team-grid">
        {summary.team_capacity.map(tc => (
          <div key={tc.team} className="team-card">
            <div className="team-card-header">
              <span className={`pill team-badge-${tc.team}`}>{tc.team}</span>
            </div>
            <div style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
              <div>Reps: {tc.active_reps}/{tc.total_reps}</div>
              <div>Leads: {tc.total_leads}</div>
              <div>Avg Capacity: {tc.avg_capacity_percentage.toFixed(0)}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}