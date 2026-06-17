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
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/workflows')}>
          <div className="stat-value">{stats.total_workflows}</div>
          <div className="stat-label">Total Workflows</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/workflows?status=completed')}>
          <div className="stat-value" style={{ color: '#22c55e' }}>{stats.completed_workflows}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/workflows?status=in_progress')}>
          <div className="stat-value" style={{ color: '#3b82f6' }}>{stats.in_progress_workflows}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/workflows?status=blocked')}>
          <div className="stat-value" style={{ color: '#ef4444' }}>{stats.blocked_workflows}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value" style={{ color: '#f97316' }}>{stats.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-value" style={{ color: '#ef4444' }}>{stats.critical_defects}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=published')}>
          <div className="stat-value" style={{ color: '#22c55e' }}>{stats.published_components}</div>
          <div className="stat-label">Published Components</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Overall Progress</h3>
        <div className="progress-bar" style={{ marginBottom: '1.5rem' }}>
          <div className="progress-track" style={{ height: '16px' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress}%` }} />
          </div>
          <span className="progress-label" style={{ fontSize: '1rem', fontWeight: 600 }}>{stats.overall_progress}%</span>
        </div>
        <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Progress by Tier</h4>
        <div className="tier-grid">
          <div className="tier-card card">
            <h4>Tier 1</h4>
            <div className="tier-progress" style={{ color: 'var(--tier-1)' }}>{stats.tier1_progress}%</div>
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${stats.tier1_progress}%`, background: 'var(--tier-1)' }} />
              </div>
            </div>
          </div>
          <div className="tier-card card">
            <h4>Tier 2</h4>
            <div className="tier-progress" style={{ color: 'var(--tier-2)' }}>{stats.tier2_progress}%</div>
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${stats.tier2_progress}%`, background: 'var(--tier-2)' }} />
              </div>
            </div>
          </div>
          <div className="tier-card card">
            <h4>Tier 3</h4>
            <div className="tier-progress" style={{ color: 'var(--tier-3)' }}>{stats.tier3_progress}%</div>
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${stats.tier3_progress}%`, background: 'var(--tier-3)' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}