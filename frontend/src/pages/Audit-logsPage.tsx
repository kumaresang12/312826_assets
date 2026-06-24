import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, Action } from '../types';
import { ACTION_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ActivityLogPage() {
  const studentId = localStorage.getItem('student_id');
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({
    student_id: studentId || undefined,
    page: 1,
    page_size: 20
  });
  const [totalPages, setTotalPages] = useState(0);
  useEffect(() => {
    loadLogs();
  }, [filters]);
  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await list_audit_logs(filters);
      setLogs(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleFilterChange = (action: Action | '') => {
    setFilters(prev => ({
      ...prev,
      action: action || undefined,
      page: 1
    }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const formatValues = (values: Record<string, unknown> | null): string => {
    if (!values) return '-';
    const keys = Object.keys(values).slice(0, 3);
    const summary = keys.map(k => `${k}: ${String(values[k])}`).join(', ');
    return keys.length < Object.keys(values).length ? `${summary}...` : summary;
  };
  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (v) => new Date(String(v)).toLocaleString()
    },
    {
      key: 'action',
      header: 'Action',
      render: (v) => <span className={`pill pill-${v}`}>{String(v).replace(/_/g, ' ')}</span>
    },
    { key: 'entity_type', header: 'Entity Type' },
    {
      key: 'old_values',
      header: 'Old Values',
      render: (v) => formatValues(v as Record<string, unknown> | null)
    },
    {
      key: 'new_values',
      header: 'New Values',
      render: (v) => formatValues(v as Record<string, unknown> | null)
    },
    {
      key: 'ip_address',
      header: 'IP Address',
      render: (v) => String(v || '-')
    }
  ];
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Activity Log</h1>
        <Link to="/profile" className="btn btn-secondary">Back to Profile</Link>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters">
            <select className="filter-select" value={filters.action || ''} onChange={e => handleFilterChange(e.target.value as Action | '')}>
              <option value="">All Actions</option>
              {ACTION_OPTIONS.map(a => (
                <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <div className="spinner" style={{ width: '32px', height: '32px' }}></div>
            </div>
          ) : error ? (
            <div className="text-center" style={{ padding: '2rem' }}>
              <p style={{ color: 'var(--color-danger)' }}>{error}</p>
              <button className="btn btn-secondary mt-1" onClick={loadLogs}>Try Again</button>
            </div>
          ) : logs.length === 0 ? (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <p>No activity recorded yet</p>
            </div>
          ) : (
            <>
              <DataTable<AuditLogResponse> data={logs} columns={columns} keyField="id" />
              {totalPages > 1 && (
                <div className="pagination">
                  <button disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>
                    Previous
                  </button>
                  <span>Page {filters.page} of {totalPages}</span>
                  <button disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}