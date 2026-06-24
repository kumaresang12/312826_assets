import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Overall Traffic</div>
          <div className="stat-value">{stats.overall_traffic_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{stats.open_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=P1')}>
          <div className="stat-label">P1 Incidents</div>
          <div className="stat-value">{stats.p1_incidents}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Recent Test Runs</div>
          <div className="stat-value">{stats.recent_test_runs}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Modules by Status</h3>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/modules?status=pending')}>
            <div className="stat-label">Pending</div>
            <div className="stat-value">{stats.modules_by_status.pending}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats.modules_by_status.in_progress}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/modules?status=testing')}>
            <div className="stat-label">Testing</div>
            <div className="stat-value">{stats.modules_by_status.testing}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/modules?status=deployed')}>
            <div className="stat-label">Deployed</div>
            <div className="stat-value">{stats.modules_by_status.deployed}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/modules?status=rollback')}>
            <div className="stat-label">Rollback</div>
            <div className="stat-value">{stats.modules_by_status.rollback}</div>
          </div>
        </div>
      </div>
    </div>
  );
}