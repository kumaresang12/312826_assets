import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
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
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!summary) return null;
  const qualityPercentage = summary.quality_gates_total > 0 ? Math.round((summary.quality_gates_passed / summary.quality_gates_total) * 100) : 0;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card accent" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Quality Gates</div>
          <div className="stat-value">{summary.quality_gates_passed}/{summary.quality_gates_total}</div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{qualityPercentage}% passing</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Traffic</div>
          <div className="stat-value">{summary.average_traffic_percentage?.toFixed(1) ?? 0}%</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header"><h3 className="section-title" style={{ margin: 0 }}>Modules by Status</h3></div>
          <div className="card-body">
            <div className="breakdown-grid">
              {Object.entries(summary.modules_by_status).map(([status, count]) => (
                <div key={status} className="breakdown-item" onClick={() => navigate(`/modules?status=${status}`)}>
                  <div className="breakdown-label">{status.replace('_', ' ')}</div>
                  <div className="breakdown-value">{count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="section-title" style={{ margin: 0 }}>Modules by Phase</h3></div>
          <div className="card-body">
            <div className="breakdown-grid">
              {Object.entries(summary.modules_by_phase).map(([phase, count]) => (
                <div key={phase} className="breakdown-item" onClick={() => navigate(`/modules?phase=${phase}`)}>
                  <div className="breakdown-label">{phase.replace('_', ' ')}</div>
                  <div className="breakdown-value">{count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="section-title" style={{ margin: 0 }}>Defects by Priority</h3></div>
          <div className="card-body">
            <div className="breakdown-grid">
              {Object.entries(summary.defects_by_priority).map(([priority, count]) => (
                <div key={priority} className="breakdown-item" onClick={() => navigate(`/defects?priority=${priority}`)}>
                  <div className="breakdown-label">{priority}</div>
                  <div className="breakdown-value">{count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}