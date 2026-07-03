import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'not_started': return 'badge-gray';
      case 'in_progress': return 'badge-blue';
      case 'completed': return 'badge-green';
      case 'on_hold': return 'badge-orange';
      default: return 'badge-gray';
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton skeleton-title" />
              <div className="loading-skeleton skeleton-text" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="card">
          <div className="card-content">
            <p className="text-error">Error loading dashboard: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={loadStats} className="btn btn-secondary">
          Refresh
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
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Overall Progress</h2>
          </div>
          <div className="card-content">
            <div className="progress-bar mb-4">
              <div 
                className="progress-fill" 
                style={{ width: `${stats.overall_completion}%` }}
              />
            </div>
            <div className="text-center">
              <span className="stat-value text-sm">{stats.overall_completion.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Team Utilization</h2>
          </div>
          <div className="card-content">
            <div className="stat-value">{stats.team_utilization.active_members}</div>
            <div className="stat-label">Active Members ({stats.team_utilization.total_members} total)</div>
            <div className="progress-bar mt-4">
              <div 
                className="progress-fill" 
                style={{ width: `${stats.team_utilization.utilization_percentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h2 className="card-title">Phase Summary</h2>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gap: '1rem' }}>
            {stats.phases_summary.map((phase, index) => (
              <div key={index} className="flex items-center justify-between p-3" style={{ background: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                <div className="flex items-center gap-3">
                  <span className="font-medium">{phase.phase_name}</span>
                  <span className={`badge ${getStatusBadgeClass(phase.status)}`}>
                    {phase.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="progress-bar" style={{ width: '100px' }}>
                    <div 
                      className="progress-fill" 
                      style={{ width: `${phase.completion_percentage}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{phase.completion_percentage.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;