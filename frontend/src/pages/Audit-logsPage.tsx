import { useState, useEffect } from 'react';
import { get_audit_logs, export_audit_logs, get_users } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, ActionType, EntityType, UserResponse } from '../types';
import { ACTION_TYPE_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await get_users({ page_size: 100 });
        setUsers(res.items);
      } catch (e) { console.error(e); }
    };
    loadUsers();
  }, []);
  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_audit_logs(params);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    if (key === 'action_type') {
      setFilters({ ...filters, action_type: value as ActionType || undefined, page: 1 });
    } else if (key === 'entity_type') {
      setFilters({ ...filters, entity_type: value as EntityType || undefined, page: 1 });
    } else {
      setFilters({ ...filters, [key]: value || undefined, page: 1 });
    }
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_audit_logs(filters);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setToast({ type: 'success', message: 'Export successful' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setExporting(false);
    }
  };
  const getActionPillClass = (action: ActionType) => {
    switch (action) {
      case 'CREATE': return 'pill-green';
      case 'UPDATE': return 'pill-blue';
      case 'DELETE': return 'pill-red';
      case 'VIEW': return 'pill-gray';
      case 'LOGIN': return 'pill-teal';
      case 'LOGOUT': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'username', header: 'User', render: (v) => (v as string) || 'System' },
    { key: 'action_type', header: 'Action', render: (v) => <span className={`pill ${getActionPillClass(v as ActionType)}`}>{v as string}</span> },
    { key: 'entity_type', header: 'Entity', render: (v) => <span className="pill pill-gray">{v as string}</span> },
    { key: 'entity_id', header: 'Entity ID', render: (v) => v ? String(v).substring(0, 8) + '...' : '-' },
    { key: 'ip_address', header: 'IP Address', render: (v) => (v as string) || '-' },
  ];
  return (
    <>
      <div className="topbar">
        <h1 className="page-title">Audit Logs</h1>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? <><span className="loading-spinner"></span> Exporting...</> : 'Export CSV'}
        </button>
      </div>
      <div className="content-area">
        <div className="card">
          <div className="filters-bar">
            <div className="filter-group">
              <label>User</label>
              <select className="filter-input" value={filters.user_id || ''} onChange={(e) => handleFilterChange('user_id', e.target.value)}>
                <option value="">All Users</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.username}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Action Type</label>
              <select className="filter-input" value={filters.action_type || ''} onChange={(e) => handleFilterChange('action_type', e.target.value)}>
                <option value="">All</option>
                {ACTION_TYPE_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Entity Type</label>
              <select className="filter-input" value={filters.entity_type || ''} onChange={(e) => handleFilterChange('entity_type', e.target.value)}>
                <option value="">All</option>
                {ENTITY_TYPE_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>Start Date</label>
              <input type="date" className="filter-input" value={filters.start_date || ''} onChange={(e) => handleFilterChange('start_date', e.target.value)} />
            </div>
            <div className="filter-group">
              <label>End Date</label>
              <input type="date" className="filter-input" value={filters.end_date || ''} onChange={(e) => handleFilterChange('end_date', e.target.value)} />
            </div>
          </div>
          {loading && <div><span className="loading-spinner"></span> Loading...</div>}
          {error && <div style={{ color: 'var(--color-danger)' }}>{error}</div>}
          {!loading && !error && (
            <>
              <DataTable<AuditLogResponse> data={logs} columns={columns} keyExtractor={(r) => r.id} onRowClick={(r) => setSelectedLog(r)} />
              <div className="pagination">
                <div className="pagination-info">Showing {logs.length} of {total} logs</div>
                <div className="pagination-controls">
                  <button className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                  <span style={{ padding: '6px 12px' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-outline" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
        {selectedLog && (
          <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Audit Log Details</h3>
                <button className="modal-close" onClick={() => setSelectedLog(null)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value">{selectedLog.id}</span></div>
                <div className="detail-row"><span className="detail-label">Timestamp</span><span className="detail-value">{new Date(selectedLog.created_at).toLocaleString()}</span></div>
                <div className="detail-row"><span className="detail-label">User</span><span className="detail-value">{selectedLog.username || 'System'}</span></div>
                <div className="detail-row"><span className="detail-label">Action</span><span className="detail-value"><span className={`pill ${getActionPillClass(selectedLog.action_type)}`}>{selectedLog.action_type}</span></span></div>
                <div className="detail-row"><span className="detail-label">Entity Type</span><span className="detail-value">{selectedLog.entity_type}</span></div>
                <div className="detail-row"><span className="detail-label">Entity ID</span><span className="detail-value">{selectedLog.entity_id || '-'}</span></div>
                <div className="detail-row"><span className="detail-label">IP Address</span><span className="detail-value">{selectedLog.ip_address || '-'}</span></div>
                <div className="detail-row"><span className="detail-label">User Agent</span><span className="detail-value" style={{ fontSize: 12 }}>{selectedLog.user_agent || '-'}</span></div>
                {selectedLog.before_value && (
                  <div style={{ marginTop: 16 }}>
                    <label className="form-label">Before Value</label>
                    <div className="json-display">{JSON.stringify(selectedLog.before_value, null, 2)}</div>
                  </div>
                )}
                {selectedLog.after_value && (
                  <div style={{ marginTop: 16 }}>
                    <label className="form-label">After Value</label>
                    <div className="json-display">{JSON.stringify(selectedLog.after_value, null, 2)}</div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelectedLog(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </>
  );
}