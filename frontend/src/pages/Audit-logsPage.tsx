import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import { AUDIT_ACTION_TYPE_OPTIONS } from '../types';
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs(params);
      setLogs(res.items || []);
      setTotalPages(res.total_pages || 1);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Date', render: (v) => v ? new Date(String(v)).toLocaleString() : '' },
    { key: 'action_type', header: 'Action', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'transport_number', header: 'Transport', render: (v, row) => (
      <span style={{ cursor: 'pointer', color: 'var(--color-primary)' }} onClick={(e) => { e.stopPropagation(); navigate(`/transports/${row.transport_id}`); }}>{String(v)}</span>
    )},
    { key: 'performed_by_name', header: 'Performed By' },
    { key: 'previous_driver_name', header: 'Previous Driver', render: (v) => v || '-' },
    { key: 'new_driver_name', header: 'New Driver', render: (v) => v || '-' },
    { key: 'reason', header: 'Reason', render: (v) => v || '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.action_type || ''} onChange={e => setFilters({ ...filters, action_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Actions</option>
            {AUDIT_ACTION_TYPE_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} placeholder="From date" />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} placeholder="To date" />
        </div>
        <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No audit logs found." />
        <div className="pagination">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <span className="pagination-info">Page {filters.page} of {totalPages}</span>
          <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}