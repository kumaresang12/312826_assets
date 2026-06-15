import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_team_worklist, get_team } from '../api-client';
import type { TaskResponse, TeamWorklistParams, TeamResponse, TaskStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TeamPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const [team, setTeam] = useState<TeamResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamWorklistParams>({});
  const columns: Column<TaskResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status' },
    { key: 'priority', header: 'Priority' },
    { key: 'due_date', header: 'Due Date' }
  ];
  useEffect(() => {
    if (!teamId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [teamRes, tasksRes] = await Promise.all([
          get_team(teamId),
          get_team_worklist(teamId, filters)
        ]);
        setTeam(teamRes);
        setTasks(tasksRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [teamId, filters]);
  return (
    <div className="page">
      <h1>Team Worklist: {team?.name || teamId}</h1>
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