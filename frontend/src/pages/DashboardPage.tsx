import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="error-state">
        <p>Unable to load dashboard. {error}</p>
        <button className="btn btn-primary" onClick={loadStats}>Retry</button>
      </div>
    );
  }
  if (!stats) return null;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h3>Overview</h3>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/worklist')}>
          <h3>Pending Tasks</h3>
          <div className="value">{stats.total_pending_tasks}</div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/worklist?task_type=Review')}>
          <h3>Review Tasks</h3>
          <div className="value" style={{ color: '#3B82F6' }}>{stats.tasks_by_type.review}</div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/worklist?task_type=Approve')}>
          <h3>Approve Tasks</h3>
          <div className="value" style={{ color: '#10B981' }}>{stats.tasks_by_type.approve}</div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/worklist?task_type=Input%20Required')}>
          <h3>Input Required</h3>
          <div className="value" style={{ color: '#F59E0B' }}>{stats.tasks_by_type.input_required}</div>
        </div>
        <div className="stat-card success">
          <h3>Completed Today</h3>
          <div className="value">{stats.completed_today}</div>
        </div>
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/projects?status=Active')}>
          <h3>Active Projects</h3>
          <div className="value">{stats.active_projects}</div>
        </div>
        <div className="stat-card">
          <h3>Total Clients</h3>
          <div className="value">{stats.total_clients}</div>
        </div>
      </div>
    </div>
  );
}