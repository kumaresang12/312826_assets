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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--color-text-secondary)' }}>Migration Progress</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--color-gray)' }}>{stats.modules_pending}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--color-blue)' }}>{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value" style={{ color: 'var(--color-yellow)' }}>{stats.modules_migrated}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value" style={{ color: 'var(--color-green)' }}>{stats.modules_verified}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--color-text-secondary)' }}>QA Metrics</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-label">Total Test Cases</div>
          <div className="stat-value">{stats.total_test_cases}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?status=active')}>
          <div className="stat-label">Active Test Cases</div>
          <div className="stat-value" style={{ color: 'var(--color-green)' }}>{stats.active_test_cases}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{stats.total_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-red)' }}>{stats.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-red)' }}>{stats.critical_defects}</div>
        </div>
      </div>
    </div>
  );
}