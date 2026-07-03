import { useState, useEffect } from 'react';
import { get_audit_logs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { ACTION_OPTIONS } from '../types';
import type { AuditLogResponse, AuditLogListParams, AuditLogsResponse } from '../types';

export default function AuditLogsPage() {
  const [data, setData] = useState<AuditLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 20,
  });

  useEffect(() => {
    const loadAuditLogs = async () => {
      setLoading(true);
      try {
        const response = await get_audit_logs(filters);
        setData(response);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadAuditLogs();
  }, [filters]);

  const handleFilterChange = (newFilters: Partial<AuditLogListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
  };

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleString(),
    },
    {
      key: 'action',
      header: 'Action',
      render: (value) => (
        <span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>
          {String(value).replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'resource_type',
      header: 'Resource Type',
    },
    {
      key: 'ip_address',
      header: 'IP Address',
    },
    {
      key: 'details',
      header: 'Details',
      render: (value) => {
        if (!value || typeof value !== 'object') return '-';
        const details = value as Record<string, unknown>;
        return Object.keys(details).length > 0 
          ? `${Object.keys(details).length} properties` 
          : '-';
      },
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <p className="page-description">View system activity and user actions</p>
      </div>

      {error && (
        <div style={{ marginBottom: '1rem', color: 'var(--error)' }}>
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Activity Log</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Action</label>
              <select
                className="form-select"
                value={filters.action || ''}
                onChange={(e) => handleFilterChange({ 
                  action: e.target.value as any || undefined 
                })}
              >
                <option value="">All Actions</option>
                {ACTION_OPTIONS.map(action => (
                  <option key={action} value={action}>
                    {action.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.start_date || ''}
                onChange={(e) => handleFilterChange({ start_date: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.end_date || ''}
                onChange={(e) => handleFilterChange({ end_date: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Student ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter student ID"
                value={filters.student_id || ''}
                onChange={(e) => handleFilterChange({ student_id: e.target.value || undefined })}
              />
            </div>
          </div>

          <DataTable
            data={data?.logs || []}
            columns={columns}
            loading={loading}
            emptyMessage="No audit logs found."
          />

          {data && data.total_pages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              marginTop: '1rem',
              padding: '1rem 0',
              borderTop: '1px solid var(--gray-200)'
            }}>
              <div style={{ color: 'var(--gray-600)' }}>
                Showing {((data.page - 1) * data.page_size) + 1} to {Math.min(data.page * data.page_size, data.total)} of {data.total} results
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handlePageChange(data.page - 1)}
                  disabled={data.page === 1}
                >
                  Previous
                </button>
                <span style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  padding: '0 1rem',
                  color: 'var(--gray-600)'
                }}>
                  Page {data.page} of {data.total_pages}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handlePageChange(data.page + 1)}
                  disabled={data.page === data.total_pages}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}