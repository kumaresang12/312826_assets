import { useState, useEffect, useCallback } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 20
  });
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadLogs = useCallback(async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const data = await list_audit_logs(params);
      setLogs(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadLogs(filters); }, [filters, loadLogs]);
  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePerformedByChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, performed_by: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const toggleRow = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };
  return (
    <div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.entity_type || ''}
          onChange={(e) => handleFilterChange('entity_type', e.target.value)}
        >
          <option value="">All Entity Types</option>
          {ENTITY_TYPE_OPTIONS.map(t => (
            <option key={t} value={t}>{formatLabel(t)}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.action || ''}
          onChange={(e) => handleFilterChange('action', e.target.value)}
        >
          <option value="">All Actions</option>
          {ACTION_OPTIONS.map(a => (
            <option key={a} value={a}>{formatLabel(a)}</option>
          ))}
        </select>
        <input
          className="date-input"
          type="date"
          placeholder="From Date"
          value={filters.date_from || ''}
          onChange={(e) => handleFilterChange('date_from', e.target.value)}
        />
        <input
          className="date-input"
          type="date"
          placeholder="To Date"
          value={filters.date_to || ''}
          onChange={(e) => handleFilterChange('date_to', e.target.value)}
        />
        <input
          className="form-input"
          type="text"
          placeholder="Performed by..."
          style={{ maxWidth: '200px' }}
          defaultValue={filters.performed_by || ''}
          onChange={(e) => handlePerformedByChange(e.target.value)}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">No audit logs found</div>
            <div className="empty-text">Try adjusting your filters</div>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}></th>
                    <th>Timestamp</th>
                    <th>Entity Type</th>
                    <th>Action</th>
                    <th>Performed By</th>
                    <th>Entity ID</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <>
                      <tr key={log.id} className="accordion-row" onClick={() => toggleRow(log.id)}>
                        <td>{expandedRow === log.id ? '▼' : '▶'}</td>
                        <td>{formatDateTime(log.created_at)}</td>
                        <td><span className={`pill ${getEntityTypePillClass(log.entity_type)}`}>{formatLabel(log.entity_type)}</span></td>
                        <td><span className={`pill ${getActionPillClass(log.action)}`}>{formatLabel(log.action)}</span></td>
                        <td>{log.performed_by || '-'}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px' }}>{log.entity_id}</td>
                      </tr>
                      {expandedRow === log.id && (
                        <tr key={`${log.id}-expanded`}>
                          <td colSpan={6} style={{ padding: 0 }}>
                            <div className="accordion-content">
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                <div>
                                  <div style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--color-danger)' }}>Old Values</div>
                                  <pre className="json-old">{log.old_values ? JSON.stringify(log.old_values, null, 2) : 'N/A'}</pre>
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--color-success)' }}>New Values</div>
                                  <pre className="json-new">{log.new_values ? JSON.stringify(log.new_values, null, 2) : 'N/A'}</pre>
                                </div>
                              </div>
                              {log.ip_address && (
                                <div style={{ marginTop: '12px', color: 'var(--color-text-muted)' }}>
                                  IP Address: {log.ip_address}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <div className="pagination-info">Showing {logs.length} of {total} logs</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '10px 16px', color: 'var(--color-text-secondary)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function getEntityTypePillClass(type: string): string {
  switch (type) {
    case 'student': return 'pill-info';
    case 'emergency_contact': return 'pill-success';
    case 'address': return 'pill-purple';
    case 'import_job': return 'pill-orange';
    default: return 'pill-gray';
  }
}
function getActionPillClass(action: string): string {
  switch (action) {
    case 'create': return 'pill-success';
    case 'read': return 'pill-info';
    case 'update': return 'pill-orange';
    case 'delete': return 'pill-danger';
    case 'import': return 'pill-purple';
    case 'export': return 'pill-teal';
    default: return 'pill-gray';
  }
}
function formatLabel(str: string): string {
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function formatDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default AuditLogsPage;