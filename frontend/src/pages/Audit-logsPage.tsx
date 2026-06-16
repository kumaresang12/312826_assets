import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, EntityType, AuditAction } from '../types';
import { ENTITY_TYPE_OPTIONS, AUDIT_ACTION_OPTIONS } from '../types';
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US');
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 50 });
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = useCallback(async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs(params);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const getActionPill = (action: AuditAction) => {
    const map: Record<string, string> = { create: 'pill-success', read: 'pill-info', update: 'pill-warning', delete: 'pill-danger', submit: 'pill-blue', verify: 'pill-purple' };
    return <span className={`pill ${map[action] || 'pill-gray'}`}>{action}</span>;
  };
  const handleEntityClick = (type: string, id: string) => {
    const routeMap: Record<string, string> = { patient: 'patients', claim: 'claims', payment: 'payments', denial: 'denials' };
    const route = routeMap[type];
    if (route) navigate(`/${route}/${id}`);
  };
  const columns = [
    { key: 'timestamp' as const, header: 'Timestamp', render: (v: string) => formatDateTime(v) },
    { key: 'entity_type' as const, header: 'Entity Type', render: (v: string) => v.charAt(0).toUpperCase() + v.slice(1) },
    { key: 'entity_id' as const, header: 'Entity ID', render: (v: string, r: AuditLogResponse) => <span className="link" onClick={() => handleEntityClick(r.entity_type, v)}>{v.slice(0, 8)}...</span> },
    { key: 'action' as const, header: 'Action', render: (v: AuditAction) => getActionPill(v) },
    { key: 'user_name' as const, header: 'User', render: (v: string | null, r: AuditLogResponse) => <span>{v || 'System'}{r.user_role ? <span style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}> ({r.user_role})</span> : ''}</span> },
    { key: 'ip_address' as const, header: 'IP Address' },
    { key: 'id' as const, header: '', render: (_: string, r: AuditLogResponse) => <button className="btn btn-sm btn-icon" onClick={() => setExpandedRow(expandedRow === r.id ? null : r.id)}>{expandedRow === r.id ? '▲' : '▼'}</button> }
  ];
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Audit Logs</h2>
        <span style={{ color: 'var(--color-text-secondary)' }}>HIPAA Compliance Trail</span>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="select" value={filters.entity_type || ''} onChange={e => setFilters(f => ({ ...f, entity_type: e.target.value as EntityType || undefined, page: 1 }))}>
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="select" value={filters.action || ''} onChange={e => setFilters(f => ({ ...f, action: e.target.value as AuditAction || undefined, page: 1 }))}>
            <option value="">All</option>
            {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.charAt(0).toUpperCase() + a.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="datetime-local" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="datetime-local" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}><div className="loading-spinner" style={{ margin: '0 auto' }} /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">📜</div><div className="empty-state-title">No audit logs found</div></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead><tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr></thead>
              <tbody>
                {logs.map(log => (
                  <tbody key={log.id}>
                    <tr>
                      {columns.map((col, j) => <td key={j}>{col.render ? (col.render as (v: unknown, r: AuditLogResponse) => React.ReactNode)(log[col.key], log) : String(log[col.key] ?? '')}</td>)}
                    </tr>
                    {expandedRow === log.id && (
                      <tr>
                        <td colSpan={columns.length} style={{ background: 'var(--color-bg-tertiary)', padding: '16px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                            <div>
                              <h4 style={{ marginBottom: '8px', color: 'var(--color-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>Old Values</h4>
                              <pre style={{ background: 'var(--color-bg)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '12px', overflow: 'auto', maxHeight: '200px' }}>
                                {log.old_values && Object.keys(log.old_values).length > 0 ? JSON.stringify(log.old_values, null, 2) : 'N/A'}
                              </pre>
                            </div>
                            <div>
                              <h4 style={{ marginBottom: '8px', color: 'var(--color-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>New Values</h4>
                              <pre style={{ background: 'var(--color-bg)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '12px', overflow: 'auto', maxHeight: '200px' }}>
                                {log.new_values && Object.keys(log.new_values).length > 0 ? JSON.stringify(log.new_values, null, 2) : 'N/A'}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {logs.length} of {total} logs</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}