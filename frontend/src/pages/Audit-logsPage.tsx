import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditAction } from '../types';
import { AUDIT_ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadData = async (p: number) => {
    setLoading(true);
    try {
      const res = await list_audit_logs({
        page: p,
        page_size: 20,
        action: actionFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined
      });
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, [actionFilter, startDate, endDate]);

  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => formatDateTime(v as string) },
    { key: 'action', header: 'Action', render: (v) => <span className="pill pill-blue">{v}</span> },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'application_number', header: 'Application #', render: (v) => v || '-' },
    { key: 'user_email', header: 'User', render: (v) => v || 'System' },
    { key: 'details', header: 'Details', render: (v) => v ? String(v).substring(0, 50) + (String(v).length > 50 ? '...' : '') : '-' },
    { key: 'ip_address', header: 'IP Address', render: (v) => v || '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={actionFilter} onChange={(e) => setActionFilter(e.target.value as AuditAction | '')}>
          <option value="">All Actions</option>
          {AUDIT_ACTION_OPTIONS.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <input
          className="filter-input"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          placeholder="Start Date"
        />
        <input
          className="filter-input"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          placeholder="End Date"
        />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading audit logs...</div>
        ) : (
          <>
            <DataTable data={logs} columns={columns} emptyMessage="No audit logs found" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}