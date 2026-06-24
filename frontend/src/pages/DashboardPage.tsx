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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className={`stat-value ${stats.open_incidents > 0 ? 'warning' : ''}`}>{stats.open_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=critical')}>
          <div className="stat-label">Critical Incidents</div>
          <div className={`stat-value ${stats.critical_incidents > 0 ? 'danger' : ''}`}>{stats.critical_incidents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.avg_test_coverage?.toFixed(1) ?? '0'}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/benchmarks')}>
          <div className="stat-label">Total Benchmarks</div>
          <div className="stat-value">{stats.total_benchmarks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Benchmarks Passed</div>
          <div className="stat-value">{stats.benchmarks_passed_percentage?.toFixed(1) ?? '0'}%</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Applications by Status</h3>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/applications?status=pending')}>
            <div className="stat-label">Pending</div>
            <div className="stat-value">{stats.applications_by_status?.pending ?? 0}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=in_progress')}>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats.applications_by_status?.in_progress ?? 0}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=testing')}>
            <div className="stat-label">Testing</div>
            <div className="stat-value">{stats.applications_by_status?.testing ?? 0}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=deployed')}>
            <div className="stat-label">Deployed</div>
            <div className="stat-value">{stats.applications_by_status?.deployed ?? 0}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/applications?status=rolled_back')}>
            <div className="stat-label">Rolled Back</div>
            <div className="stat-value">{stats.applications_by_status?.rolled_back ?? 0}</div>
          </div>
        </div>
      </div>
    </div>
  );
}