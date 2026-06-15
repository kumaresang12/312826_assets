import { useState, useEffect } from 'react';
import { get_recent_activity } from '../api-client';
import type { RecentActivityResponse, RecentActivityParams, TaskActivityResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function RecentActivityPage() {
  const [activity, setActivity] = useState<TaskActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RecentActivityParams>({});
  const columns: Column<TaskActivityResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'task_id', header: 'Task ID' },
    { key: 'action', header: 'Action' },
    { key: 'user_id', header: 'User ID' },
    { key: 'created_at', header: 'Created At' }
  ];
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res: RecentActivityResponse = await get_recent_activity(filters);
        setActivity(res.items);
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
      <h1>Recent Activity</h1>
      <div className="filters">
        <input
          type="number"
          placeholder="Limit"
          value={filters.limit || ''}
          onChange={e => setFilters({ ...filters, limit: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        activity.length === 0 ? <div className="empty">No activity found.</div> : <DataTable data={activity} columns={columns} />
      )}
    </div>
  );
}