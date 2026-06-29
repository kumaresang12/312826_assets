import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, EntityType, AuditAction } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const data = await list_audit_logs(params);
      setLogs(data.items);
      setTotal(data.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const openDetail = (log: AuditLogResponse) => {
    setSelectedLog(log);
    setShowDetailModal(true);
  };
  const handleExport = async () => {
    try {
      const allData = await list_audit_logs({ ...filters, page: 1, page_size: 1000 });
      const csv = [
        ['Timestamp', 'Entity Type', 'Entity ID', 'Action', 'Actor Type', 'Actor ID', 'IP Address'].join(','),
        ...allData.items.map(l => [
          new Date(l.created_at).toISOString(),
          l.entity_type,
          l.entity_id,
          l.action,
          l.actor_type,
          l.actor_id || '',
          l.ip_address || '',
        ].join(','))
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Export complete', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: v => new Date(v as string).toLocaleString() },
    { key: 'entity_type', header: 'Entity Type', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'action', header: 'Action', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'actor_type', header: 'Actor', render: (_, row) => `${row.actor_type}${row.actor_id ? ` (${row.actor_id.slice(0, 8)}...)` : ''}` },
    { key: 'id', header: 'Details', render: (_, row) => (
      <button className="btn-icon" title="View Details" onClick={() => openDetail(row)}>👁</button>
    )},
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button className="btn btn-secondary" onClick={handleExport}>Export CSV</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.entity_type || ''} onChange={e => setFilters(f => ({ ...f, entity_type: e.target.value as EntityType || undefined, page: 1 }))}>
          <option value="">All Entities</option>
          {ENTITY_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="filter-select" value={filters.action || ''} onChange={e => setFilters(f => ({ ...f, action: e.target.value as AuditAction || undefined, page: 1 }))}>
          <option value="">All Actions</option>
          {ACTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <input className="filter-input" type="date" placeholder="From" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input className="filter-input" type="date" placeholder="To" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        <DataTable data={logs} columns={columns} keyField="id" loading={loading} emptyMessage="No audit logs found" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {logs.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showDetailModal && selectedLog && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Audit Log Details</h3><button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><label>ID</label><p style={{ fontSize: '0.75rem', wordBreak: 'break-all' }}>{selectedLog.id}</p></div>
                <div className="detail-item"><label>Timestamp</label><p>{new Date(selectedLog.created_at).toLocaleString()}</p></div>
                <div className="detail-item"><label>Entity Type</label><p><span className="pill pill-gray">{selectedLog.entity_type}</span></p></div>
                <div className="detail-item"><label>Entity ID</label><p style={{ fontSize: '0.75rem', wordBreak: 'break-all' }}>{selectedLog.entity_id}</p></div>
                <div className="detail-item"><label>Action</label><p><span className="pill pill-blue">{selectedLog.action}</span></p></div>
                <div className="detail-item"><label>Actor Type</label><p>{selectedLog.actor_type}</p></div>
                {selectedLog.actor_id && <div className="detail-item"><label>Actor ID</label><p style={{ fontSize: '0.75rem', wordBreak: 'break-all' }}>{selectedLog.actor_id}</p></div>}
                {selectedLog.ip_address && <div className="detail-item"><label>IP Address</label><p>{selectedLog.ip_address}</p></div>}
              </div>
              {selectedLog.changes && (
                <div style={{ marginTop: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Changes</label>
                  <pre style={{ background: 'var(--color-bg)', padding: '0.75rem', borderRadius: 'var(--radius)', fontSize: '0.75rem', overflow: 'auto', maxHeight: '200px' }}>
                    {JSON.stringify(selectedLog.changes, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}