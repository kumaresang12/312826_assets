import { useState, useEffect } from 'react';
import { get_audit_logs, get_users, export_audit_logs } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, UserResponse } from '../types';
import { ACTION_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
type Action = typeof ACTION_OPTIONS[number];
type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  useEffect(() => {
    loadUsers();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadUsers = async () => {
    try {
      const res = await get_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_audit_logs(filters);
      setLogs(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSort = (key: string) => {
    if (key !== 'created_at') return;
    setFilters(f => ({
      ...f,
      order: f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const clearFilters = () => {
    setFilters({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  };
  const handleExport = async () => {
    if (!filters.date_from || !filters.date_to) {
      setToast('Please select date range to export');
      return;
    }
    setExporting(true);
    try {
      const blob = await export_audit_logs(filters.date_from, filters.date_to);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${filters.date_from}-${filters.date_to}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      setToast('Export downloaded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Time', render: v => formatDateTime(String(v)) },
    { key: 'user_name', header: 'User', render: v => v ?? 'System' },
    { key: 'action', header: 'Action', render: v => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID', render: v => v ? <span className="patient-number" style={{ fontSize: '0.75rem' }}>{String(v).substring(0, 8)}...</span> : '—' },
    { key: 'ip_address', header: 'IP Address', render: v => v ?? '—' },
    {
      key: 'id', header: '', render: (_, row) => (
        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setExpandedId(expandedId === row.id ? null : row.id); }}>
          {expandedId === row.id ? '▼' : '▶'}
        </button>
      )
    }
  ];
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1>Audit Logs</h1>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting || !filters.date_from || !filters.date_to}>
          {exporting ? 'Exporting...' : '📥 Export CSV'}
        </button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">User</label>
            <select
              className="select"
              value={filters.user_id ?? ''}
              onChange={e => setFilters(f => ({ ...f, user_id: e.target.value || undefined, page: 1 }))}
            >
              <option value="">All Users</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Action</label>
            <select
              className="select"
              value={filters.action ?? ''}
              onChange={e => setFilters(f => ({ ...f, action: e.target.value as Action || undefined, page: 1 }))}
            >
              <option value="">All Actions</option>
              {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Entity Type</label>
            <select
              className="select"
              value={filters.entity_type ?? ''}
              onChange={e => setFilters(f => ({ ...f, entity_type: e.target.value as EntityType || undefined, page: 1 }))}
            >
              <option value="">All Types</option>
              {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              type="date"
              className="input"
              value={filters.date_from ?? ''}
              onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              type="date"
              className="input"
              value={filters.date_to ?? ''}
              onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
            />
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear Filters</button>
          </div>
        </div>
        <DataTable
          data={logs}
          columns={columns}
          loading={loading}
          keyExtractor={l => l.id}
          sortBy={filters.sort_by}
          order={filters.order}
          onSort={handleSort}
        />
        {logs.map(log => expandedId === log.id && (
          <div key={`expand-${log.id}`} className="expand-panel">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <strong>Before Value:</strong>
                <pre>{log.before_value ? JSON.stringify(log.before_value, null, 2) : 'N/A'}</pre>
              </div>
              <div>
                <strong>After Value:</strong>
                <pre>{log.after_value ? JSON.stringify(log.after_value, null, 2) : 'N/A'}</pre>
              </div>
            </div>
            {log.user_agent && (
              <div style={{ marginTop: '1rem' }}>
                <strong>User Agent:</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>{log.user_agent}</div>
              </div>
            )}
          </div>
        ))}
        <div className="pagination">
          <div className="pagination-info">
            Showing {logs.length} of {total} logs
          </div>
          <div className="pagination-buttons">
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === 1}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >Previous</button>
            <span style={{ padding: '0 1rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === totalPages}
              onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>{toast}</div>}
    </div>
  );
}