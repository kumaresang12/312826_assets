import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div>
        <h1 className="page-title">Dashboard</h1>
        <div className="stats-grid">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skeleton" style={{ height: '100px' }} />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h1 className="page-title">Dashboard</h1>
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/worklist?status=NEW')}>
          <div className="stat-value">{stats?.new_tasks ?? 0}</div>
          <div className="stat-label">New Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist?status=IN_PROGRESS')}>
          <div className="stat-value">{stats?.in_progress_tasks ?? 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist?status=PENDING_REVIEW')}>
          <div className="stat-value">{stats?.pending_review_tasks ?? 0}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/worklist?status=OVERDUE')}>
          <div className="stat-value">{stats?.overdue_tasks ?? 0}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/worklist?priority=CRITICAL')}>
          <div className="stat-value">{stats?.critical_priority_tasks ?? 0}</div>
          <div className="stat-label">Critical Priority</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/worklist?priority=HIGH')}>
          <div className="stat-value">{stats?.high_priority_tasks ?? 0}</div>
          <div className="stat-label">High Priority</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/worklist?due_date_from=${today}&due_date_to=${today}`)}>
          <div className="stat-value">{stats?.tasks_due_today ?? 0}</div>
          <div className="stat-label">Due Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.tasks_due_this_week ?? 0}</div>
          <div className="stat-label">Due This Week</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats?.completed_tasks ?? 0}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_tasks ?? 0}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
      </div>
    </div>
  );
}