import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_activity_logs, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ActivityResponse, ActivityLogListParams, UserResponse, ActionType, EntityType } from '../types';
import { ACTION_TYPE_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
export default function ActivityPage() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<ActivityResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ActivityLogListParams>({
    user_id: undefined,
    action_type: undefined,
    entity_type: undefined,
    date_from: '',
    date_to: '',
    page: 1,
    page_size: 20
  });
  const loadActivities = useCallback(async (params: ActivityLogListParams) => {
    setLoading(true);
    try {
      const data = await list_activity_logs(params);
      setActivities(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadUsers = useCallback(async () => {
    try {
      const data = await list_users({ page_size: 100 });
      setUsers(data.items);
    } catch (e) {
      console.error(e);
    }
  }, []);
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);
  useEffect(() => {
    loadActivities(filters);
  }, [filters, loadActivities]);
  const clearFilters = () => {
    setFilters({
      user_id: undefined,
      action_type: undefined,
      entity_type: undefined,
      date_from: '',
      date_to: '',
      page: 1,
      page_size: 20
    });
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };
  const columns: Column<ActivityResponse>[] = [
    {
      key: 'user_name',
      header: 'User',
      render: (_, row) => (
        <span className="link" onClick={() => navigate(`/users/${row.user_id}`)}>
          {row.user_name}
        </span>
      )
    },
    {
      key: 'action_type',
      header: 'Action',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>
    },
    {
      key: 'entity_type',
      header: 'Entity',
      render: (v) => String(v)
    },
    { key: 'description', header: 'Description' },
    { key: 'ip_address', header: 'IP Address', render: (v) => v || '-' },
    {
      key: 'created_at',
      header: 'Time',
      render: (v) => formatDate(v as string)
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Activity Logs</h1>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.user_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, user_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Users</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.action_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, action_type: e.target.value as ActionType || undefined, page: 1 }))}
        >
          <option value="">All Actions</option>
          {ACTION_TYPE_OPTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.entity_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, entity_type: e.target.value as EntityType || undefined, page: 1 }))}
        >
          <option value="">All Entities</option>
          {ENTITY_TYPE_OPTIONS.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <input
          type="date"
          className="filter-input"
          value={filters.date_from || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value, page: 1 }))}
        />
        <input
          type="date"
          className="filter-input"
          value={filters.date_to || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value, page: 1 }))}
        />
        <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <>
            <DataTable data={activities} columns={columns} />
            <div className="pagination">
              <span style={{ marginRight: 'auto', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                {total} total logs
              </span>
              <button
                className="pagination-btn"
                disabled={filters.page === 1}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
              >
                Prev
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${filters.page === p ? 'active' : ''}`}
                  onClick={() => setFilters((f) => ({ ...f, page: p }))}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={filters.page === totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}