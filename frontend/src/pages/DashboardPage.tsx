import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_dashboard_summary();
      setData(res);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><div className="empty-state-text">{error}</div><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!data) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card kpi-card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value">{data.migration_progress_percentage.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '12px' }}>
            <div className="progress-fill" style={{ width: `${data.migration_progress_percentage}%` }}></div>
          </div>
          <div className="stat-change">{data.components_migrated} / {data.total_components} components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Current Wave</div>
          <div className="stat-value">Wave {data.current_wave}</div>
          <div className="stat-change">{data.current_wave_name}</div>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>{data.current_wave_progress.toFixed(1)}% complete</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical&status=open')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value" style={{ color: data.open_defects_critical > 0 ? 'var(--accent-red)' : 'inherit' }}>{data.open_defects_critical}</div>
          <div className="stat-change" style={{ color: 'var(--accent-orange)' }}>{data.open_defects_high} high, {data.open_defects_total} total open</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/testing')}>
          <div className="stat-label">Test Pass Rate</div>
          <div className="stat-value" style={{ color: data.test_pass_rate >= 95 ? 'var(--accent-green)' : data.test_pass_rate >= 80 ? 'var(--accent-yellow)' : 'var(--accent-red)' }}>{data.test_pass_rate.toFixed(1)}%</div>
          <div className="stat-change">{data.test_pass_rate >= 95 ? 'Excellent' : data.test_pass_rate >= 80 ? 'Good' : 'Needs attention'}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Components</div>
          <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
            <div><span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-green)' }}>{data.components_migrated}</span><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Migrated</div></div>
            <div><span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-blue)' }}>{data.components_in_progress}</span><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>In Progress</div></div>
            <div><span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--accent-gray)' }}>{data.components_pending}</span><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Pending</div></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/budget')}>
          <div className="stat-label">Budget</div>
          <div className="stat-value">${(data.budget_spent / 1000).toFixed(0)}k</div>
          <div className="progress-bar" style={{ marginTop: '8px' }}>
            <div className="progress-fill" style={{ width: `${data.budget_percentage}%`, background: data.budget_percentage > 90 ? 'var(--accent-red)' : data.budget_percentage > 75 ? 'var(--accent-yellow)' : 'var(--gradient-start)' }}></div>
          </div>
          <div className="stat-change">{data.budget_percentage.toFixed(1)}% of ${(data.budget_total / 1000).toFixed(0)}k used</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Performance</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '8px' }}>
            <div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Bundle Size</div><div style={{ fontWeight: '600' }}>{data.current_bundle_size_kb.toFixed(0)}kb <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ {data.target_bundle_size_kb.toFixed(0)}kb</span></div></div>
            <div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>FCP</div><div style={{ fontWeight: '600' }}>{data.current_fcp_ms.toFixed(0)}ms <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ {data.target_fcp_ms.toFixed(0)}ms</span></div></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Timeline</div>
          <div className="stat-value">{data.days_remaining}</div>
          <div className="stat-change">days remaining</div>
          <div style={{ marginTop: '8px' }}><span className={`pill ${data.on_track ? 'pill-green' : 'pill-red'}`}>{data.on_track ? 'On Track' : 'At Risk'}</span></div>
        </div>
      </div>
    </div>
  );
}