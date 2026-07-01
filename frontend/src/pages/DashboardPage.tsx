import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, TaskResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card card-clickable stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{summary.total_projects}</div>
        </div>
        <div className="card card-clickable stat-card" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{summary.active_projects}</div>
        </div>
        <div className="card card-clickable stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="card card-clickable stat-card" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className={`stat-value ${summary.overdue_tasks > 0 ? 'danger' : ''}`}>{summary.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">To Do</div>
          <div className="stat-value">{summary.tasks_by_status.todo}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.tasks_by_status.in_progress}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">In Review</div>
          <div className="stat-value">{summary.tasks_by_status.in_review}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Done</div>
          <div className="stat-value">{summary.tasks_by_status.done}</div>
        </div>
      </div>
      <div className="card stat-card" style={{ marginBottom: '1rem' }}>
        <div className="stat-label">Team Members</div>
        <div className="stat-value">{summary.total_team_members}</div>
      </div>
      <div className="recent-tasks">
        <h2 className="detail-section-title">Recent Tasks</h2>
        <div className="card">
          {summary.recent_tasks.length === 0 ? (
            <div className="empty-state">No recent tasks</div>
          ) : (
            summary.recent_tasks.map((task: TaskResponse) => (
              <div key={task.id} className="recent-task-item" onClick={() => navigate(`/tasks/${task.id}`)}>
                <div className="task-info">
                  <div className="task-title">{task.title}</div>
                  <div className="task-meta">{task.project_name} • {task.task_number}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}