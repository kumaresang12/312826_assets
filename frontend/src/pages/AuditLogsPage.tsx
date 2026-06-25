import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_audit_logs, get_users } from '../api-client';
import { ACTION_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
import type { AuditLogResponse, AuditLogListParams, UserResponse, Action, EntityType } from '../types';
export default function AuditLogsPage() {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const [filters, setFilters] = useState<AuditLogListParams>({
    user_id: searchParams.get('user_id') || undefined,
    action: (searchParams.get('action') as Action) || undefined,
    entity_type: (searchParams.get('entity_type') as EntityType) || undefined,
    date_from: searchParams.get('date_from') === 'today' ? today : searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
    page: 1,
    page_size: 20,
  });
  const loadLogs = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await get_audit_logs(params);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const res = await get_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      console.error('Failed to load users for filter', e);
    }
  };
  useEffect(() => {
    loadUsers();
  }, []);
  useEffect(() => {
    loadLogs(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const getActionPill = (action: Action) => {
    const colors: Record<Action, string> = { create: 'pill-green', read: 'pill-gray', update: 'pill-blue', delete: 'pill-red', login: 'pill-purple', logout: 'pill-orange' };
    return <span className={`pill ${colors[action]}`}>{action}</span>;
  };
  const getEntityPill = (entity: EntityType) => {
    const colors: Record<EntityType, string> = { user: 'pill-blue', configuration: 'pill-yellow', system: 'pill-gray' };
    return <span className={`pill ${colors[entity]}`}>{entity}</span>;
  };
  const formatDateTime = (d: string) => new Date(d).toLocaleString();
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Time', render: (v) => formatDateTime(v as string) },
    { key: 'user_name', header: 'User', render: (v) => (v as string) || 'System' },
    { key: 'action', header: 'Action', render: (v) => getActionPill(v as Action) },
    { key: 'entity_type', header: 'Entity Type', render: (v) => getEntityPill(v as EntityType) },
    { key: 'description', header: 'Description' },
    { key: 'ip_address', header: 'IP Address', render: (v) => (v as string) || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">User</label>
          <select className="filter-select" value={filters.user_id || ''} onChange={(e) => setFilters((f) => ({ ...f, user_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Users</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="filter-select" value={filters.action || ''} onChange={(e) => setFilters((f) => ({ ...f, action: (e.target.value || undefined) as Action | undefined, page: 1 }))}>
            <option value="">All Actions</option>
            {ACTION_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="filter-select" value={filters.entity_type || ''} onChange={(e) => setFilters((f) => ({ ...f, entity_type: (e.target.value || undefined) as EntityType | undefined, page: 1 }))}>
            <option value="">All Types</option>
            {ENTITY_TYPE_OPTIONS.map((et) => <option key={et} value={et}>{et}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable
          data={logs}
          columns={columns}
          loading={loading}
          emptyMessage="No audit logs found"
          onRowClick={(log) => setSelectedLog(log)}
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Audit Log Details</h2>
              <button className="btn-icon" onClick={() => setSelectedLog(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">ID</div><div className="detail-value">{selectedLog.id}</div></div>
                <div className="detail-item"><div className="detail-label">Time</div><div className="detail-value">{formatDateTime(selectedLog.created_at)}</div></div>
                <div className="detail-item"><div className="detail-label">User</div><div className="detail-value">{selectedLog.user_name || 'System'}</div></div>
                <div className="detail-item"><div className="detail-label">User ID</div><div className="detail-value">{selectedLog.user_id || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Action</div><div className="detail-value">{getActionPill(selectedLog.action)}</div></div>
                <div className="detail-item"><div className="detail-label">Entity Type</div><div className="detail-value">{getEntityPill(selectedLog.entity_type)}</div></div>
                <div className="detail-item"><div className="detail-label">Entity ID</div><div className="detail-value">{selectedLog.entity_id || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">IP Address</div><div className="detail-value">{selectedLog.ip_address || '-'}</div></div>
              </div>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Description</label>
                <div className="detail-value">{selectedLog.description}</div>
              </div>
              <div className="form-group">
                <label className="form-label">User Agent</label>
                <div className="detail-value" style={{ fontSize: '0.8125rem', wordBreak: 'break-all' }}>{selectedLog.user_agent || '-'}</div>
              </div>
              {selectedLog.changes && (
                <div className="form-group">
                  <label className="form-label">Changes</label>
                  <div className="json-view">{JSON.stringify(selectedLog.changes, null, 2)}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedLog(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}