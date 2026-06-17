import { useState, useEffect } from 'react';
import { list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UserResponse, UserListParams } from '../types';
import { USER_ROLE_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({ page: 1, page_size: 25 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_users(filters);
        setUsers(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const columns: Column<UserResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className="pill pill-new">{String(v)}</span> },
    { key: 'is_available', header: 'Available', render: (v) => v ? '✓ Yes' : '✗ No' },
    { key: 'current_task_count', header: 'Tasks' }
  ];

  return (
    <div>
      <h1 className="page-title">Users</h1>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Role</span>
          <select value={filters.role || ''} onChange={(e) => setFilters(f => ({ ...f, role: (e.target.value as UserListParams['role']) || undefined, page: 1 }))}>
            <option value="">All</option>
            {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Available Only</span>
          <input type="checkbox" checked={filters.available_only || false} onChange={(e) => setFilters(f => ({ ...f, available_only: e.target.checked || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable<UserResponse>
          data={users}
          columns={columns}
          loading={loading}
          emptyMessage="No users found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}