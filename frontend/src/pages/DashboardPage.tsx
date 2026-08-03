import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async () => {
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

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadSummary} title="Refresh">
          🔄
        </button>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Modules Completed</div>
          <div className="stat-value success">{summary.modules_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">Modules In Progress</div>
          <div className="stat-value primary">{summary.modules_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=not_started')}>
          <div className="stat-label">Not Started</div>
          <div className="stat-value">{summary.modules_not_started}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{summary.overall_progress_percent}%</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Current Phase</div>
          <div className="stat-value">{summary.current_phase}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Total Team Members</div>
          <div className="stat-value">{summary.total_team_members}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Team Trained</div>
          <div className="stat-value success">{summary.team_trained_count}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className={`stat-value ${summary.average_test_coverage < 85 ? 'warning' : 'success'}`}>
            {summary.average_test_coverage}%
          </div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/risks?status=identified')}>
          <div className="stat-label">Open Risks</div>
          <div className="stat-value warning">{summary.open_risks_count}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/risks?severity=critical')}>
          <div className="stat-label">Critical Risks</div>
          <div className="stat-value danger">{summary.critical_risks_count}</div>
        </div>
      </div>
    </div>
  );
}