import { useState, useEffect } from 'react';
import { list_audit_logs, list_users } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, UserResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AuditLogsPage() {
  const [data, setData] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, u] = await Promise.all([list_audit_logs(filters), list_users({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setUsers(u.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'user_id', header: 'User', render: v => (v ? users.find(u => u.id === v)?.full_name || String(v) : 'System') },
    { key: 'action', header: 'Action' },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID', render: v => v ? String(v).substring(0, 8) + '...' : '-' },
    { key: 'ip_address', header: 'IP', render: v => v ? String(v) : '-' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Audit Logs</h1></div>
      <div className="filters">
        <select value={filters.user_id || ''} onChange={e => setFilters({ ...filters, user_id: e.target.value || undefined, page: 1 })}><option value="">All Users</option>{users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select>
        <select value={filters.action || ''} onChange={e => setFilters({ ...filters, action: e.target.value as AuditLogListParams['action'] || undefined, page: 1 })}><option value="">All Actions</option><option value="create">create</option><option value="update">update</option><option value="delete">delete</option><option value="login">login</option><option value="logout">logout</option></select>
        <input type="text" placeholder="Entity type..." value={filters.entity_type || ''} onChange={e => setFilters({ ...filters, entity_type: e.target.value || undefined, page: 1 })} />
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No audit logs found.</div> : <DataTable<AuditLogResponse> data={data} columns={columns} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}