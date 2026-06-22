import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;
  const stats = [
    { label: 'Total Applications', value: summary.total_applications, onClick: () => navigate('/applications') },
    { label: 'Completed', value: summary.completed_migrations, onClick: () => navigate('/applications?status=completed'), color: 'var(--color-success)' },
    { label: 'In Progress', value: summary.in_progress_migrations, onClick: () => navigate('/applications?status=migrating'), color: 'var(--color-info)' },
    { label: 'Failed', value: summary.failed_migrations, onClick: () => navigate('/applications?status=failed'), color: 'var(--color-error)' },
    { label: 'Pending', value: summary.pending_migrations, onClick: () => navigate('/applications?status=pending') },
    { label: 'Active Deployments', value: summary.active_deployments, onClick: () => navigate('/deployments') }
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        {stats.map(stat => (
          <div key={stat.label} className="stat-card" onClick={stat.onClick}>
            <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_data_size_gb.toFixed(2)}</div>
          <div className="stat-label">Total Data (GB)</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.migrated_data_size_gb.toFixed(2)}</div>
          <div className="stat-label">Migrated Data (GB)</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Wave Progress</div>
        <div className="card-body">
          {summary.waves_summary.length === 0 ? (
            <div className="empty-state"><p>No waves configured yet.</p></div>
          ) : (
            summary.waves_summary.map(wave => (
              <div key={wave.wave_id} className="wave-card" onClick={() => navigate('/waves')}>
                <div className="wave-card-header">
                  <span className="wave-card-title">Wave {wave.wave_number}: {wave.wave_name}</span>
                  <span className={`pill pill-${getWaveStatusColor(wave.status)}`}>{wave.status.replace('_', ' ')}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${wave.progress_percent}%` }}></div>
                </div>
                <div className="wave-card-progress">{wave.completed_count} / {wave.application_count} applications ({wave.progress_percent.toFixed(1)}%)</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
function getWaveStatusColor(status: string): string {
  switch (status) {
    case 'not_started': return 'gray';
    case 'in_progress': return 'blue';
    case 'completed': return 'green';
    case 'blocked': return 'red';
    default: return 'gray';
  }
}