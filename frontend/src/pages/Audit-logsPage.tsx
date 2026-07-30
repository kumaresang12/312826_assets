import { useState, useEffect } from 'react';
import { list_audit_logs, export_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadLogs = async (p: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs(p);
      setLogs(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadLogs(filters); }, [filters]);
  const handleExport = async () => {
    try {
      const blob = await export_audit_logs({ entity_type: filters.entity_type, from_date: filters.from_date, to_date: filters.to_date });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit-logs.csv';
      a.click();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: v => new Date(v as string).toLocaleString() },
    { key: 'entity_type', header: 'Entity', render: v => <span className="pill pill-gray">{v as string}</span> },
    { key: 'action', header: 'Action', render: v => <span className={`pill ${v === 'create' ? 'pill-green' : v === 'update' ? 'pill-yellow' : 'pill-red'}`}>{v as string}</span> },
    { key: 'entity_id', header: 'Entity ID', render: v => <code style={{ fontSize: 12 }}>{(v as string).slice(0, 8)}...</code> },
    { key: 'user_name', header: 'User' },
    { key: 'ip_address', header: 'IP Address' },
    { key: 'id', header: '', render: (_, row) => <button className="icon-btn" onClick={e => { e.stopPropagation(); setExpandedId(expandedId === row.id ? null : row.id); }}>{expandedId === row.id ? '▲' : '▼'}</button> }
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Audit Logs ({total})</h2>
        <button className="btn btn-secondary" onClick={handleExport}>📥 Export</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="filter-select" value={filters.entity_type || ''} onChange={e => setFilters({ ...filters, entity_type: e.target.value as AuditLogListParams['entity_type'], page: 1 })}>
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="filter-select" value={filters.action || ''} onChange={e => setFilters({ ...filters, action: e.target.value as AuditLogListParams['action'], page: 1 })}>
            <option value="">All</option>
            {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="filter-input" value={filters.from_date || ''} onChange={e => setFilters({ ...filters, from_date: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="filter-input" value={filters.to_date || ''} onChange={e => setFilters({ ...filters, to_date: e.target.value, page: 1 })} />
        </div>
      </div>
      <div className="card">
        <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No audit logs found" />
        {expandedId && (
          <div style={{ padding: 16, borderTop: '1px solid var(--border)' }}>
            <h4 style={{ marginBottom: 8 }}>Changes</h4>
            <pre className="changes-json">{JSON.stringify(logs.find(l => l.id === expandedId)?.changes, null, 2)}</pre>
          </div>
        )}
      </div>
      <div className="card pagination">
        <div className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</div>
        <div className="pagination-btns">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}