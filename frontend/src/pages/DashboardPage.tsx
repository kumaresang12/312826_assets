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
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value accent">{summary.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{summary.components_pending}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.components_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value success">{summary.components_migrated}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value success">{summary.components_verified}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value accent">{summary.migration_percentage.toFixed(1)}%</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${summary.migration_percentage}%` }} />
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value warning">{summary.open_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=P1')}>
          <div className="stat-label">P1 Incidents</div>
          <div className="stat-value danger">{summary.p1_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=P2')}>
          <div className="stat-label">P2 Incidents</div>
          <div className="stat-value warning">{summary.p2_incidents}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Avg Proficiency</div>
          <div className="stat-value accent">{summary.team_avg_proficiency.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Total Training Hours</div>
          <div className="stat-value">{summary.total_training_hours}</div>
        </div>
      </div>
    </div>
  );
}