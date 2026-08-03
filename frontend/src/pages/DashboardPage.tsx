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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return <div className="empty-state"><p>No data available</p></div>;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.components_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.components_completed}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{stats.open_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?severity=p0_critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{stats.critical_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Not Started</div>
          <div className="stat-value">{stats.components_not_started}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card success">
          <div className="stat-label">Quality Gates Passed</div>
          <div className="stat-value">{stats.quality_gates_passed}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Quality Gates Failed</div>
          <div className="stat-value">{stats.quality_gates_failed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.avg_unit_test_coverage?.toFixed(1) ?? 0}%</div>
        </div>
      </div>
    </div>
  );
}