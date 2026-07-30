import { useEffect, useState } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, AuditAction } from '../types';
import { AUDIT_ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogListParams>({
    action: undefined, start_date: '', end_date: '', page: 1, page_size: 20
  });
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_audit_logs(filters);
      setLogs(res.items);
      setTotal(res.total);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };
  const getActionPill = (action: string) => {
    const isApprove = action.includes('APPROVED') || action.includes('CREATED');
    const isReject = action.includes('REJECTED') || action.includes('DELETED');
    return <span className={`pill ${isApprove ? 'pill-green' : isReject ? 'pill-red' : 'pill-blue'}`}>{action.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'admin_name', header: 'Admin', render: (v, r) => String(v || r.admin_id.slice(0, 8)) },
    { key: 'action', header: 'Action', render: v => getActionPill(String(v)) },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID', render: v => String(v).slice(0, 8) + '...' },
    { key: 'details', header: 'Details', render: v => v ? JSON.stringify(v).slice(0, 30) + '...' : '-' }
  ];
  return (
    <div>
      <div className="page-header"><h1>Audit Logs</h1></div>
      <div className="card">
        <div className="filters">
          <select value={filters.action || ''} onChange={e => setFilters({ ...filters, action: e.target.value as AuditAction || undefined, page: 1 })}>
            <option value="">All Actions</option>
            {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
          </select>
          <input type="date" value={filters.start_date || ''} onChange={e => setFilters({ ...filters, start_date: e.target.value, page: 1 })} placeholder="Start Date" />
          <input type="date" value={filters.end_date || ''} onChange={e => setFilters({ ...filters, end_date: e.target.value, page: 1 })} placeholder="End Date" />
        </div>
        <DataTable data={logs} columns={columns} keyField="id" loading={loading} emptyMessage="No audit logs found" />
        {total > filters.page_size! && (
          <div className="pagination">
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page! - 1 })}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters({ ...filters, page: filters.page! + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}