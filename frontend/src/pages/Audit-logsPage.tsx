import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, Action } from '../types';
import { ACTION_OPTIONS } from '../types';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<AuditLogListParams>({
    registration_id: undefined,
    action: undefined,
    from_date: undefined,
    to_date: undefined,
    page: 1,
    page_size: 20
  });
  const [regIdInput, setRegIdInput] = useState('');
  const [regIdDebounce, setRegIdDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_audit_logs(params);
      setLogs(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleRegIdChange = (value: string) => {
    setRegIdInput(value);
    if (regIdDebounce) clearTimeout(regIdDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, registration_id: value || undefined, page: 1 }));
    }, 300);
    setRegIdDebounce(timeout);
  };

  const handleActionChange = (value: string) => {
    setFilters(f => ({ ...f, action: value ? (value as Action) : undefined, page: 1 }));
  };

  const handleFromDateChange = (value: string) => {
    setFilters(f => ({ ...f, from_date: value || undefined, page: 1 }));
  };

  const handleToDateChange = (value: string) => {
    setFilters(f => ({ ...f, to_date: value || undefined, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };

  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString();

  const formatChanges = (changes: Record<string, unknown> | null) => {
    if (!changes) return '-';
    const keys = Object.keys(changes);
    if (keys.length === 0) return '-';
    return keys.slice(0, 3).join(', ') + (keys.length > 3 ? '...' : '');
  };

  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: v => formatDateTime(v as string) },
    {
      key: 'action',
      header: 'Action',
      render: v => <span className={`pill pill-${v}`}>{v as string}</span>
    },
    { key: 'registration_id', header: 'Registration ID', render: v => (v as string | null) || '-' },
    { key: 'ip_address', header: 'IP Address' },
    { key: 'changes', header: 'Changes', render: (_, row) => formatChanges(row.changes) }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button className="btn-icon" onClick={() => loadData(filters)} title="Refresh">
          🔄
        </button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Registration ID..."
          value={regIdInput}
          onChange={e => handleRegIdChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.action || ''}
          onChange={e => handleActionChange(e.target.value)}
        >
          <option value="">All Actions</option>
          {ACTION_OPTIONS.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <input
          type="date"
          className="filter-input"
          value={filters.from_date || ''}
          onChange={e => handleFromDateChange(e.target.value)}
          placeholder="From date"
        />
        <input
          type="date"
          className="filter-input"
          value={filters.to_date || ''}
          onChange={e => handleToDateChange(e.target.value)}
          placeholder="To date"
        />
        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          {total} log{total !== 1 ? 's' : ''}
        </span>
      </div>
      {error && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-body" style={{ color: 'var(--color-danger)' }}>{error}</div>
        </div>
      )}
      <DataTable
        data={logs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found."
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const pageNum = Math.max(1, page - 2) + i;
            if (pageNum > totalPages) return null;
            return (
              <button
                key={pageNum}
                className={`pagination-btn ${pageNum === page ? 'active' : ''}`}
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}