import React, { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogParams, EntityType, AuditAction } from '../types';
import { ENTITY_TYPE_OPTIONS, AUDIT_ACTION_OPTIONS } from '../types';
function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AuditLogParams>({ page: 1, page_size: 20 });
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = useCallback(async (params: AuditLogParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs(params);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  const handleFilterChange = (key: keyof AuditLogParams, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: v => new Date(String(v)).toLocaleString() },
    { key: 'entity_type', header: 'Entity', render: v => <span className={`pill ${String(v)}`}>{String(v)}</span> },
    { key: 'entity_id', header: 'Entity ID', render: v => String(v).slice(0, 8) + '...' },
    { key: 'action', header: 'Action', render: v => <span className={`pill ${String(v)}`}>{String(v)}</span> },
    { key: 'performed_by', header: 'Performed By', render: v => v ? String(v) : 'System' },
    {
      key: 'changes', header: 'Changes', render: (v, row) => (
        <div className="changes-cell">
          <button className="changes-toggle" onClick={() => toggleRow(row.id)}>
            {expandedRows.has(row.id) ? '▼ Hide' : '▶ Show'} Changes
          </button>
          {expandedRows.has(row.id) && (
            <div className="changes-content">{JSON.stringify(v, null, 2)}</div>
          )}
        </div>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">System activity and change history</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="select" value={filters.entity_type || ''} onChange={e => handleFilterChange('entity_type', e.target.value as EntityType)}>
            <option value="">All Entities</option>
            {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="select" value={filters.action || ''} onChange={e => handleFilterChange('action', e.target.value as AuditAction)}>
            <option value="">All Actions</option>
            {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input type="datetime-local" className="input" value={filters.start_date || ''} onChange={e => handleFilterChange('start_date', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input type="datetime-local" className="input" value={filters.end_date || ''} onChange={e => handleFilterChange('end_date', e.target.value)} />
        </div>
      </div>
      <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No audit logs found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {logs.length} of {total} logs</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default AuditLogsPage;