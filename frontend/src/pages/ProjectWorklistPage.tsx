import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project_worklist } from '../api-client';
import type { WorklistResponse, WorklistParams, Task, TaskStatus, TaskPriority } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProjectWorklistPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistParams>({ page: 1, page_size: 20 });
  useEffect(() => {
    if (!projectId) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_project_worklist(projectId, filters);
        setData(res);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId, filters]);
  const columns: Column<Task>[] = [
    { key: 'id', header: 'Task ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status' },
    { key: 'priority', header: 'Priority' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'created_by_id', header: 'Created By' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!data || data.items.length === 0) return <div className="empty">No tasks in project worklist.</div>;
  const totalPages = data.total_pages || 1;
  return (
    <div className="page">
      <div className="page-header">
        <h1>Project Worklist</h1>
        <button onClick={() => navigate('/projects')}>Back to Projects</button>
      </div>
      <div className="filters">
        <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as TaskStatus | undefined, page: 1 })}>
          <option value="">All Statuses</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="blocked">Blocked</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: (e.target.value || undefined) as TaskPriority | undefined, page: 1 })}>
          <option value="">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
      <DataTable<Task> data={data.items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/tasks/${row.id}`)} />
      <div className="pagination">
        <button disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
        <span>Page {filters.page || 1} of {totalPages}</span>
        <button disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
    </div>
  );
}