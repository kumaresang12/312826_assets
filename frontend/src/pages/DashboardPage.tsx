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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/migrations')}>
          <div className="stat-label">Total Migrations</div>
          <div className="stat-value">{stats.total_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=in_progress')}>
          <div className="stat-label">Migrations In Progress</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.migrations_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/migrations?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.migrations_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-executions')}>
          <div className="stat-label">Total Tests</div>
          <div className="stat-value">{stats.total_tests}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/test-executions?result=passed')}>
          <div className="stat-label">Tests Passed</div>
          <div className="stat-value">{stats.tests_passed}</div>
        </div>
        <div className="stat-card error" onClick={() => navigate('/test-executions?result=failed')}>
          <div className="stat-label">Failed Tests</div>
          <div className="stat-value">{stats.tests_failed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{stats.total_defects}</div>
        </div>
        <div className="stat-card error" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{stats.open_defects}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{stats.critical_defects}</div>
        </div>
      </div>
    </div>
  );
}