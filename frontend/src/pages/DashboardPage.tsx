import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_stats } from '../api-client';
import type { StatsResponse } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await get_stats();
        setStats(data);
        setError(null);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and productivity</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/tasks?status=pending')}>
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{stats.pending_tasks}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/tasks?status=completed')}>
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value">{stats.completed_tasks}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.overdue_tasks}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Completion Rate</h2>
        </div>
        <div className="card-content">
          <div style={{ fontSize: '24px', fontWeight: '600' }}>
            {stats.completion_rate.toFixed(1)}%
          </div>
        </div>
      </div>

      {stats.category_breakdown.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h2 className="card-title">Tasks by Category</h2>
          </div>
          <div className="card-content">
            {stats.category_breakdown.map((item) => (
              <div key={item.category_name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>{item.category_name}</span>
                <span style={{ fontWeight: '600' }}>{item.task_count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}