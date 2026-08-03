import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getRiskPill = (risk: string) => {
    const colors: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${colors[risk] || 'pill-gray'}`}>{risk}</span>;
  };
  const getProgressColor = (percent: number) => {
    if (percent >= 80) return 'progress-green';
    if (percent >= 50) return 'progress-yellow';
    return 'progress-red';
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
          <div className="stat-sub">{summary.completed_waves} completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-sub">{summary.overall_progress_percent}% overall progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value">{summary.migrated_components}</div>
          <div className="stat-sub">Verified & complete</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects_count}</div>
          <div className="stat-sub">Needs attention</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=p1')}>
          <div className="stat-label">P1 Defects</div>
          <div className="stat-value" style={{ color: 'var(--red)' }}>{summary.p1_defects_count}</div>
          <div className="stat-sub">Critical issues</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">P2 Defects</div>
          <div className="stat-value" style={{ color: 'var(--orange)' }}>{summary.p2_defects_count}</div>
          <div className="stat-sub">High priority</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Test Coverage Averages</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <label>Unit Coverage</label>
              <span>{summary.avg_unit_coverage?.toFixed(1) ?? 0}%</span>
              <div className="progress-bar" style={{ marginTop: 8 }}>
                <div className={`progress-fill ${getProgressColor(summary.avg_unit_coverage ?? 0)}`} style={{ width: `${summary.avg_unit_coverage ?? 0}%` }} />
              </div>
            </div>
            <div className="detail-item">
              <label>Integration Coverage</label>
              <span>{summary.avg_integration_coverage?.toFixed(1) ?? 0}%</span>
              <div className="progress-bar" style={{ marginTop: 8 }}>
                <div className={`progress-fill ${getProgressColor(summary.avg_integration_coverage ?? 0)}`} style={{ width: `${summary.avg_integration_coverage ?? 0}%` }} />
              </div>
            </div>
            <div className="detail-item">
              <label>E2E Coverage</label>
              <span>{summary.avg_e2e_coverage?.toFixed(1) ?? 0}%</span>
              <div className="progress-bar" style={{ marginTop: 8 }}>
                <div className={`progress-fill ${getProgressColor(summary.avg_e2e_coverage ?? 0)}`} style={{ width: `${summary.avg_e2e_coverage ?? 0}%` }} />
              </div>
            </div>
            <div className="detail-item">
              <label>Avg Lighthouse Score</label>
              <span className={`badge ${summary.avg_lighthouse_score >= 90 ? 'badge-green' : summary.avg_lighthouse_score >= 70 ? 'badge-yellow' : 'badge-red'}`}>
                {summary.avg_lighthouse_score ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="card waves-summary">
        <div className="card-header">Waves Overview</div>
        <div className="card-body">
          {summary.waves_summary.length === 0 ? (
            <div className="empty-state"><p>No waves found.</p></div>
          ) : (
            summary.waves_summary.map((wave) => (
              <div key={wave.id} className="wave-row" onClick={() => navigate(`/waves/${wave.id}`)}>
                <span className="wave-name">{wave.name}</span>
                <div className="wave-progress">
                  <div className="progress-bar">
                    <div className={`progress-fill ${getProgressColor(wave.progress_percent)}`} style={{ width: `${wave.progress_percent}%` }} />
                  </div>
                </div>
                {getStatusPill(wave.status)}
                <span style={{ marginLeft: 8 }}>{getRiskPill(wave.risk_level)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}