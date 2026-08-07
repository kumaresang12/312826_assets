import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditLog, AuditLogListParams } from '../types';
import { EVENT_TYPE_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const data = await list_audit_logs({ ...params, page });
      setLogs(data.items);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleRowClick = (log: AuditLog) => {
    const routes: Record<string, string> = {
      rejection_email: '/rejection-emails',
      email_template: '/email-templates',
      candidate: '/candidates'
    };
    const base = routes[log.entity_type];
    if (base) navigate(`${base}/${log.entity_id}`);
  };
  const getEventPill = (type: string) => {
    const colors: Record<string, string> = {
      email_created: 'pill-blue', email_approved: 'pill-green', email_rejected: 'pill-red',
      email_sent: 'pill-green', email_failed: 'pill-red', template_created: 'pill-blue',
      template_updated: 'pill-orange', candidate_updated: 'pill-purple', exception_triggered: 'pill-orange'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace(/_/g, ' ')}</span>;
  };
  const getEntityPill = (type: string) => {
    const colors: Record<string, string> = { rejection_email: 'pill-blue', email_template: 'pill-purple', candidate: 'pill-teal' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<AuditLog>[] = [
    { key: 'event_type', header: 'Event', render: (v) => getEventPill(v as string) },
    { key: 'entity_type', header: 'Entity', render: (v) => getEntityPill(v as string) },
    { key: 'actor', header: 'Actor' },
    { key: 'description', header: 'Description' },
    { key: 'created_at', header: 'Time', render: (v) => new Date(v as string).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input placeholder="Entity ID or actor..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Event Type</label>
          <select value={filters.event_type || ''} onChange={e => setFilters({ ...filters, event_type: e.target.value as typeof filters.event_type || undefined })}>
            <option value="">All</option>
            {EVENT_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select value={filters.entity_type || ''} onChange={e => setFilters({ ...filters, entity_type: e.target.value as typeof filters.entity_type || undefined })}>
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <DataTable data={logs} columns={columns} onRowClick={handleRowClick}
            actions={log => (
              <button className="btn-icon" onClick={() => setSelectedLog(log)}>👁️</button>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {selectedLog && (
        <div className="modal-overlay" onClick={() => setSelectedLog(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Audit Log Details</h3>
              <button className="btn-icon" onClick={() => setSelectedLog(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Event Type</span><span className="detail-value">{getEventPill(selectedLog.event_type)}</span></div>
              <div className="detail-row"><span className="detail-label">Entity Type</span><span className="detail-value">{getEntityPill(selectedLog.entity_type)}</span></div>
              <div className="detail-row"><span className="detail-label">Entity ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{selectedLog.entity_id}</span></div>
              <div className="detail-row"><span className="detail-label">Actor</span><span className="detail-value">{selectedLog.actor}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{selectedLog.description}</span></div>
              <div className="detail-row"><span className="detail-label">Time</span><span className="detail-value">{new Date(selectedLog.created_at).toLocaleString()}</span></div>
              {selectedLog.metadata && (
                <div style={{ marginTop: '1rem' }}>
                  <div className="detail-label" style={{ marginBottom: '0.5rem' }}>Metadata</div>
                  <pre style={{ background: 'var(--bg)', padding: '1rem', borderRadius: 'var(--radius)', fontSize: '0.75rem', overflow: 'auto' }}>
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedLog(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { handleRowClick(selectedLog); setSelectedLog(null); }}>View Entity</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}