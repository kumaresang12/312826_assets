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

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{summary.completed_modules}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_modules}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/modules?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value">{summary.blocked_modules}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-label">Overall Progress</div>
        <div className="stat-value" style={{ marginBottom: '0.5rem' }}>{summary.overall_progress}%</div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${summary.overall_progress}%` }}></div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card warning" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?severity=p0')}>
          <div className="stat-label">P0 Defects</div>
          <div className="stat-value">{summary.p0_defects}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/defects?severity=p1')}>
          <div className="stat-label">P1 Defects</div>
          <div className="stat-value">{summary.p1_defects}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Days Without Critical Defect</div>
          <div className="stat-value">{summary.days_without_critical_defect}</div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginTop: '1rem' }}>
        <div className="stat-card primary" onClick={() => navigate('/teams')}>
          <div className="stat-label">Total Teams</div>
          <div className="stat-value">{summary.total_teams}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
      </div>
    </div>
  );
}