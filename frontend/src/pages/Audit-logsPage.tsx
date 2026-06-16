import { useEffect, useState } from 'react';
import { list_audit_logs, list_users } from '../api-client';
import DataTable from '../components/DataTable';
import type { AuditLogResponse, UserResponse, AuditLogListParams, AuditAction, AuditStatus } from '../types';
import { AUDIT_ACTION_OPTIONS, AUDIT_STATUS_OPTIONS } from '../types';
type Column<T> = { key: keyof T; header: string; render?: (value: T[keyof T], row: T) => React.ReactNode; };
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => {
    loadUsers();
  }, []);
  useEffect(() => {
    loadLogs();
  }, [filters]);
  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await list_audit_logs(filters);
      setLogs(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const data = await list_users({ page_size: 100 });
      setUsers(data.items);
    } catch (err) {
      console.error(err);
    }
  };
  const handleViewDetails = (log: AuditLogResponse) => {
    setSelectedLog(log);
    setShowDetailsModal(true);
  };
  const getActionPill = (action: AuditAction) => {
    return <span className="pill pill-info">{action}</span>;
  };
  const getStatusPill = (status: AuditStatus) => {
    return <span className={`pill ${status === 'success' ? 'pill-success' : 'pill-error'}`}>{status}</span>;
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Time', render: v => new Date(v as string).toLocaleString() },
    { key: 'user_email', header: 'User', render: v => (v as string | null) || '-' },
    { key: 'action', header: 'Action', render: (_, row) => getActionPill(row.action) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'ip_address', header: 'IP Address' },
    { key: 'id', header: 'Details', render: (_, row) => (
      <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); handleViewDetails(row); }}>View</button>
    )}
  ];
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">View system activity and security events</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">User</label>
          <select className="select" value={filters.user_id || ''} onChange={e => setFilters(prev => ({ ...prev, user_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Users</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.email}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="select" value={filters.action || ''} onChange={e => setFilters(prev => ({ ...prev, action: e.target.value as AuditAction || undefined, page: 1 }))}>
            <option value="">All Actions</option>
            {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as AuditStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {AUDIT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.from_date?.split('T')[0] || ''} onChange={e => setFilters(prev => ({ ...prev, from_date: e.target.value ? `${e.target.value}T00:00:00Z` : undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.to_date?.split('T')[0] || ''} onChange={e => setFilters(prev => ({ ...prev, to_date: e.target.value ? `${e.target.value}T23:59:59Z` : undefined, page: 1 }))} />
        </div>
        <div className="filter-group" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button className="btn btn-ghost btn-icon" onClick={loadLogs}>🔄</button>
        </div>
      </div>
      <div className="card">
        <DataTable<AuditLogResponse> data={logs} columns={columns} loading={loading} emptyMessage="No audit logs found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {logs.length} of {total} logs</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters(prev => ({ ...prev, page: p }))}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showDetailsModal && selectedLog && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Audit Log Details</h3>
              <button className="modal-close" onClick={() => setShowDetailsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Log ID</div>
                  <div className="detail-value" style={{ fontSize: '12px', fontFamily: 'monospace' }}>{selectedLog.id}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Time</div>
                  <div className="detail-value">{new Date(selectedLog.created_at).toLocaleString()}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">User</div>
                  <div className="detail-value">{selectedLog.user_email || '-'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Action</div>
                  <div className="detail-value">{getActionPill(selectedLog.action)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">{getStatusPill(selectedLog.status)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">IP Address</div>
                  <div className="detail-value">{selectedLog.ip_address}</div>
                </div>
              </div>
              <div className="detail-item" style={{ marginTop: '20px' }}>
                <div className="detail-label">User Agent</div>
                <div className="detail-value" style={{ fontSize: '12px', wordBreak: 'break-all' }}>{selectedLog.user_agent || '-'}</div>
              </div>
              {selectedLog.details && (
                <div className="detail-item" style={{ marginTop: '20px' }}>
                  <div className="detail-label">Details</div>
                  <pre style={{ background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-sm)', fontSize: '12px', overflow: 'auto', maxHeight: '200px' }}>
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailsModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}