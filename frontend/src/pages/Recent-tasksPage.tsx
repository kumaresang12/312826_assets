import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_tasks } from '../api-client';
import type { Task } from '../types';
export default function RecentTasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await get_recent_tasks(10);
        setTasks(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state text-danger">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Recent Tasks</h1>
      </div>
      <div className="card">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z"/>
            </svg>
            <p>No recent tasks found</p>
          </div>
        ) : (
          <div className="recent-tasks-list">
            {tasks.map((task) => (
              <div key={task.id} className="recent-task-item" onClick={() => navigate('/tasks')}>
                <div>
                  <span className="recent-task-title">{task.title}</span>
                  {task.project_name && (
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                      in {task.project_name}
                    </span>
                  )}
                </div>
                <div className="recent-task-meta">
                  <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                  {task.due_date && (
                    <span className={task.is_overdue ? 'text-danger' : ''} style={{ fontSize: '0.75rem' }}>
                      {new Date(task.due_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}