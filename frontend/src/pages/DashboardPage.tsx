import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_tasks } from '../api-client';
import type { DashboardStats, TaskResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [statsData, tasksData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_tasks(5),
        ]);
        setStats(statsData);
        setRecentTasks(tasksData.items);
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
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and projects</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{ padding: 20, background: 'white', borderRadius: 12, border: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/worklist')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: 'var(--color-secondary)' }}>{stats.total_tasks}</div>
          <div style={{ color: 'var(--color-primary)' }}>Total Tasks</div>
        </div>
        <div style={{ padding: 20, background: 'white', borderRadius: 12, border: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/worklist?status=pending')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: 'var(--color-orange)' }}>{stats.pending_tasks}</div>
          <div style={{ color: 'var(--color-primary)' }}>Pending Tasks</div>
        </div>
        <div style={{ padding: 20, background: 'white', borderRadius: 12, border: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/worklist?status=completed')}>
          <div style={{ fontSize: 32, fontWeight: 600, color: 'var(--color-teal)' }}>{stats.completed_tasks}</div>
          <div style={{ color: 'var(--color-primary)' }}>Completed Tasks</div>
        </div>
      </div>
      <div style={{ background: 'white', borderRadius: 12, border: '1px solid var(--color-text-secondary)', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 500 }}>Recent Tasks</h2>
          <button onClick={() => navigate('/worklist')} style={{ background: 'none', border: 'none', color: 'var(--color-teal)', cursor: 'pointer' }}>View All Tasks</button>
        </div>
        {recentTasks.length === 0 ? (
          <div className="empty-state">No recent tasks</div>
        ) : (
          <div>
            {recentTasks.map((task) => (
              <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/worklist')}>
                <div>
                  <div style={{ fontWeight: 500 }}>{task.client_name}</div>
                  <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{task.project_name} — {task.step_name}</div>
                </div>
                <span className={`status-btn ${task.status}`} style={{ pointerEvents: 'none' }}>
                  {task.status === 'completed' ? 'Completed' : task.task_type.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}