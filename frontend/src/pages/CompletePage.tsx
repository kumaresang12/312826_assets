import { useState, useEffect } from 'react';
import { get_tasks, toggle_task_completion } from '../api-client';
import type { TaskResponse } from '../types';
export default function CompletePage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadTasks();
  }, []);
  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await get_tasks({ status: 'completed', limit: 100 });
      setTasks(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleMarkActive = async (task: TaskResponse) => {
    try {
      await toggle_task_completion(task.id, false);
      setTasks(prev => prev.filter(t => t.id !== task.id));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Completed Tasks</h1>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No completed tasks</div>
            <div className="empty-state-text">Complete some tasks to see them here</div>
          </div>
        ) : (
          <div className="card-body" style={{ padding: 0 }}>
            {tasks.map(task => (
              <div key={task.id} className="recent-task-item" style={{ opacity: 0.7 }}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={true}
                  onChange={() => handleMarkActive(task)}
                />
                <span className="task-title" style={{ textDecoration: 'line-through' }}>{task.title}</span>
                <span className={`pill pill-${task.priority}`}>{task.priority}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}