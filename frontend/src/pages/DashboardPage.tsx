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
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card highlight" onClick={() => navigate('/migration-waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migration-waves?status=in_progress')}>
          <div className="stat-label">Waves In Progress</div>
          <div className="stat-value">{summary.waves_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/migration-waves?status=completed')}>
          <div className="stat-label">Waves Completed</div>
          <div className="stat-value">{summary.waves_completed}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/migration-waves?risk_level=high')}>
          <div className="stat-label">High Risk Waves</div>
          <div className="stat-value">{summary.high_risk_waves}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Components Completed</div>
          <div className="stat-value">{summary.components_completed}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-label">Components Blocked</div>
          <div className="stat-value">{summary.components_blocked}</div>
        </div>
        <div className="stat-card highlight" onClick={() => navigate('/components')}>
          <div className="stat-label">Analytics Integrated</div>
          <div className="stat-value">{summary.analytics_integrated_count}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{summary.critical_defects}</div>
        </div>
      </div>
    </div>
  );
}