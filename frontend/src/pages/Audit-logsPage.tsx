import { useState, useEffect } from 'react';
import { list_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, ActionType } from '../types';
export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({
    action_type: '',
    from_date: '',
    to_date: '',
    page: 1,
    page_size: 20
  });
  const loadData = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const data = await list_audit_logs(params);
      setLogs(data.items || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setTotalPages(data.total_pages || 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    setFilters({ ...filters, [key]: value, page: 1 });
  };
  const actionPillClass = (action: ActionType | undefined) => {
    if (action === 'APPROVE') return 'pill pill-green';
    if (action === 'REJECT') return 'pill pill-red';
    if (action === 'VIEW') return 'pill pill-blue';
    return 'pill pill-gray';
  };
  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Date/Time',
      render: (val) => val ? new Date(String(val)).toLocaleString() : 'N/A'
    },
    { key: 'admin_email', header: 'Admin' },
    { key: 'student_name', header: 'Student' },
    {
      key: 'action_type',
      header: 'Action',
      render: (val) => <span className={actionPillClass(val as ActionType)}>{String(val || '')}</span>
    },
    {
      key: 'details',
      header: 'Details',
      render: (val) => val ? String(val).substring(0, 50) + (String(val).length > 50 ? '...' : '') : 'N/A'
    }
  ];
  return (
    <div>
      <div className="filters">
        <select
          className="form-select filter-input"
          value={filters.action_type || ''}
          onChange={(e) => handleFilterChange('action_type', e.target.value)}
        >
          <option value="">All Actions</option>
          <option value="APPROVE">Approve</option>
          <option value="REJECT">Reject</option>
          <option value="VIEW">View</option>
        </select>
        <input
          type="date"
          className="form-input filter-input"
          placeholder="From date"
          value={filters.from_date || ''}
          onChange={(e) => handleFilterChange('from_date', e.target.value)}
        />
        <input
          type="date"
          className="form-input filter-input"
          placeholder="To date"
          value={filters.to_date || ''}
          onChange={(e) => handleFilterChange('to_date', e.target.value)}
        />
      </div>
      {error && <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading audit logs...</div>
        ) : logs.length === 0 ? (
          <div className="empty-state">No audit logs found</div>
        ) : (
          <DataTable<AuditLogResponse> data={logs} columns={columns} />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            disabled={page === 1}
            onClick={() => setFilters({ ...filters, page: page - 1 })}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {totalPages} ({total} total)
          </span>
          <button
            className="pagination-btn"
            disabled={page === totalPages}
            onClick={() => setFilters({ ...filters, page: page + 1 })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}