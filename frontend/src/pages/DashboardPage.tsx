import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    try {
      setError(null);
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="stats-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="stat-card loading-skeleton" style={{ height: '120px' }} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
          <button onClick={loadStats} className="btn btn-primary">Retry</button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="card-header" style={{ marginBottom: '2rem', padding: '0', border: 'none', background: 'transparent' }}>
        <h3 className="card-title">Migration Dashboard</h3>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="icon-btn refresh-btn"
          title="Refresh stats"
        >
          {refreshing ? '⟳' : '↻'}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{stats.completed_components}</div>
          <div className="stat-label">Completed Components</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{stats.in_progress_components}</div>
          <div className="stat-label">In Progress Components</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value">{stats.blocked_components}</div>
          <div className="stat-label">Blocked Components</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-value">{stats.active_projects}</div>
          <div className="stat-label">Active Projects</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
          <div className="stat-label">Overall Completion</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.current_phase}</div>
          <div className="stat-label">Current Phase</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.weeks_remaining}</div>
          <div className="stat-label">Weeks Remaining</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h4 className="card-title">Progress Overview</h4>
        </div>
        <div className="card-body">
          <div className="progress-bar" style={{ width: '100%', height: '20px', marginBottom: '1rem' }}>
            <div 
              className="progress-fill" 
              style={{ width: `${stats.completion_percentage}%` }}
            />
          </div>
          <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
            {stats.completed_components} of {stats.total_components} components completed
          </p>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;