import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, toggle_task_completion } from '../api-client';
import type { TaskResponse } from '../types';
export default function TogglePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_task(id);
        setTask(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleToggle = async () => {
    if (!id) return;
    setToggling(true);
    try {
      const updated = await toggle_task_completion(id);
      setTask(updated);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setToggling(false);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading task...</p>
      </div>
    );
  }
  if (error) {
    return <div className="empty-state"><p>Error: {error}</p></div>;
  }
  if (!task) {
    return <div className="empty-state"><p>Task not found</p></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Task Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ marginBottom: 16 }}>{task.text}</h2>
        <p><strong>Status:</strong> {task.completed ? 'Completed' : 'Pending'}</p>
        <p><strong>Priority:</strong> {task.priority}</p>
        {task.category_name && <p><strong>Category:</strong> {task.category_name}</p>}
        {task.due_date && <p><strong>Due:</strong> {task.due_date}</p>}
        <div style={{ marginTop: 24 }}>
          <button className="btn btn-primary" onClick={handleToggle} disabled={toggling}>
            {toggling ? 'Updating...' : task.completed ? 'Mark as Pending' : 'Mark as Complete'}
          </button>
        </div>
      </div>
    </div>
  );
}