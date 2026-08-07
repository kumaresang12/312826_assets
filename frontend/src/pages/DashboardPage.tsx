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
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/onboardings')}>
          <div className="stat-label">Total Onboardings</div>
          <div className="stat-value">{stats.total_onboardings}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/onboardings?status=pending')}>
          <div className="stat-label">Pending Onboardings</div>
          <div className="stat-value">{stats.pending_onboardings}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/onboardings?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_onboardings}</div>
        </div>
        <div className="card stat-card success" onClick={() => navigate('/onboardings?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completed_onboardings}</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/onboardings?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value">{stats.blocked_onboardings}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/exceptions?status=open')}>
          <div className="stat-label">Open Exceptions</div>
          <div className="stat-value">{stats.open_exceptions}</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/exceptions?severity=P1')}>
          <div className="stat-label">P1 Exceptions</div>
          <div className="stat-value">{stats.p1_exceptions}</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/exceptions?severity=P2')}>
          <div className="stat-label">P2 Exceptions</div>
          <div className="stat-value">{stats.p2_exceptions}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/onboardings')}>
          <div className="stat-label">Upcoming Start Dates</div>
          <div className="stat-value">{stats.upcoming_start_dates}</div>
        </div>
      </div>
    </div>
  );
}