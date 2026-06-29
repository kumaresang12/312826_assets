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
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading...</div>;
  }
  if (error) {
    return <div className="empty-state"><p>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-icon blue">📁</div>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-icon blue">🔄</div>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.projects_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-icon green">✅</div>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.projects_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/quality-checks')}>
          <div className="stat-icon blue">🔍</div>
          <div className="stat-label">Quality Checks</div>
          <div className="stat-value">{stats.total_quality_checks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/quality-checks?result=passed')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-label">Checks Passed</div>
          <div className="stat-value">{stats.checks_passed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/quality-checks?result=failed')}>
          <div className="stat-icon red">✗</div>
          <div className="stat-label">Checks Failed</div>
          <div className="stat-value">{stats.checks_failed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/support-tickets?status=open')}>
          <div className="stat-icon orange">🎫</div>
          <div className="stat-label">Open Tickets</div>
          <div className="stat-value">{stats.open_tickets}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/support-tickets?priority=critical')}>
          <div className="stat-icon red">🚨</div>
          <div className="stat-label">Critical Tickets</div>
          <div className="stat-value">{stats.critical_tickets}</div>
        </div>
      </div>
    </div>
  );
}