import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_users } from '../api-client';
import type { UserResponse, UserListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function UsersPage() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserListParams>({
    role: (searchParams.get('role') as Role) || undefined,
    search: '', page: 1, page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters.role, filters.page, filters.page_size]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => loadData(), 300);
    setDebounce(timeout);
    return () => { if (debounce) clearTimeout(debounce); };
  }, [filters.search]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_users(filters);
      setUsers(res.items);
      setTotal(res.total);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };
  const getRolePill = (role: string) => {
    return <span className={`pill ${role === 'ADMIN' ? 'pill-purple' : 'pill-blue'}`}>{role}</span>;
  };
  const columns: Column<UserResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'role', header: 'Role', render: v => getRolePill(String(v)) },
    { key: 'email_verified', header: 'Verified', render: v => v ? <span className="pill pill-green">Yes</span> : <span className="pill pill-gray">No</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header"><h1>Users</h1></div>
      <div className="card">
        <div className="filters">
          <input type="text" placeholder="Search by name or email..." value={filters.search || ''}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as Role || undefined, page: 1 })}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <DataTable data={users} columns={columns} keyField="id" loading={loading} emptyMessage="No users found" />
        {total > filters.page_size! && (
          <div className="pagination">
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page! - 1 })}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters({ ...filters, page: filters.page! + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}