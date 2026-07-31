import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, AuditAction, EntityType } from '../types';
import { AUDIT_ACTION_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AuditLogListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs({ ...params, page });
      setLogs(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const t = setTimeout(() => { setPage(1); setFilters(f => ({ ...f, search: value || undefined })); }, 300);
    setDebounceTimer(t);
  };

  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };

  const getActionPillClass = (action: AuditAction) => {
    switch (action) {
      case 'CREATE': return 'pill-create';
      case 'READ': return 'pill-read';
      case 'UPDATE': return 'pill-update';
      case 'DELETE': return 'pill-delete';
      default: return '';
    }
  };

  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'action', header: 'Action', render: (v) => <span className={`pill ${getActionPillClass(v as AuditAction)}`}>{String(v)}</span> },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID', render: (v) => <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{String(v).slice(0, 8)}...</span> },
    { key: 'user_name', header: 'User' },
    { key: 'ip_address', header: 'IP Address' },
    { key: 'id', header: '', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={() => setExpandedId(expandedId === row.id ? null : row.id)}>
        {expandedId === row.id ? 'Hide' : 'Details'}
      </button>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="filters-row">
        <input type="text" className="filter-input" placeholder="Search by user or entity..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => handleFilterChange('action', e.target.value)}>
          <option value="">All Actions</option>
          {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="filter-select" onChange={e => handleFilterChange('entity_type', e.target.value)}>
          <option value="">All Entity Types</option>
          {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
      </div>
      <div className="card">
        {loading ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map(i => (
                  <tr key={i}>
                    {columns.map((_, j) => <td key={j}><div className="skeleton" style={{ width: '80%' }}></div></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">No audit logs found</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>{columns.map((col, i) => <th key={i}>{col.header}</th>)}</tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <>
                    <tr key={log.id}>
                      {columns.map((col, j) => (
                        <td key={j}>
                          {col.render ? col.render(log[col.key], log) : String(log[col.key] ?? '')}
                        </td>
                      ))}
                    </tr>
                    {expandedId === log.id && (
                      <tr key={`${log.id}-expanded`}>
                        <td colSpan={columns.length}>
                          <div className="collapsible-panel">
                            <strong>Entity ID:</strong> {log.entity_id}<br />
                            <strong>User ID:</strong> {log.user_id}<br />
                            <strong>Changes:</strong><br />
                            {log.changes ? JSON.stringify(log.changes, null, 2) : 'No changes recorded'}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}