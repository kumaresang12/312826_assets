import { useState, useEffect } from 'react';
import { get_my_tasks } from '../api-client';
import type { TaskResponse, MyTasksParams, TaskStatus, TaskPriority } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MyTasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MyTasksParams>({ user_id: '' });
  const columns: Column<TaskResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status' },
    { key: 'priority', header: 'Priority' },
    { key: 'due_date', header: 'Due Date' }
  ];
  useEffect(() => {
    if (!filters.user_id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_my_tasks(filters);
        setTasks(res.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  return (
    <div className="page">
      <h1>My Tasks</h1>
      <div className="filters">
        <input
          type="text"
          placeholder="User ID"
          value={filters.user_id}
          onChange={e => setFilters({ ...filters, user_id: e.target.value })}
        />
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as TaskStatus | undefined })}>
          <option value="">All Status</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="blocked">Blocked</option>
          <option value="archived">Archived</option>
        </select>
        <select value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: (e.target.value || undefined) as TaskPriority | undefined })}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        tasks.length === 0 ? <div className="empty">No tasks found.</div> : <DataTable data={tasks} columns={columns} />
      )}
    </div>
  );
}