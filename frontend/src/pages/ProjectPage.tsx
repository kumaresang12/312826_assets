import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_project_worklist, get_project } from '../api-client';
import type { TaskResponse, ProjectWorklistParams, ProjectResponse, TaskStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectWorklistParams>({});
  const columns: Column<TaskResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status' },
    { key: 'priority', header: 'Priority' },
    { key: 'due_date', header: 'Due Date' }
  ];
  useEffect(() => {
    if (!projectId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [projectRes, tasksRes] = await Promise.all([
          get_project(projectId),
          get_project_worklist(projectId, filters)
        ]);
        setProject(projectRes);
        setTasks(tasksRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [projectId, filters]);
  return (
    <div className="page">
      <h1>Project Worklist: {project?.name || projectId}</h1>
      <div className="filters">
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as TaskStatus | undefined })}>
          <option value="">All Status</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="blocked">Blocked</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        tasks.length === 0 ? <div className="empty">No tasks found.</div> : <DataTable data={tasks} columns={columns} />
      )}
    </div>
  );
}