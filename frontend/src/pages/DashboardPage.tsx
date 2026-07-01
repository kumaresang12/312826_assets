import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-label">Projects In Progress</div>
          <div className="stat-value warning">{stats.projects_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-label">Projects Completed</div>
          <div className="stat-value success">{stats.projects_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/entities')}>
          <div className="stat-label">Total Entities</div>
          <div className="stat-value">{stats.total_entities}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/entities?migration_status=verified')}>
          <div className="stat-label">Entities Verified</div>
          <div className="stat-value success">{stats.entities_verified}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-comparisons')}>
          <div className="stat-label">Total Tests</div>
          <div className="stat-value">{stats.total_tests}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-comparisons?test_result=passed')}>
          <div className="stat-label">Tests Passed</div>
          <div className="stat-value success">{stats.tests_passed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-comparisons?test_result=failed')}>
          <div className="stat-label">Tests Failed</div>
          <div className="stat-value error">{stats.tests_failed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Pass Rate</div>
          <div className="stat-value">{stats.overall_pass_rate !== null ? `${stats.overall_pass_rate.toFixed(1)}%` : 'N/A'}</div>
        </div>
      </div>
    </div>
  );
}