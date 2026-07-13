import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  AuditLogResponse, 
  AuditLogListParams,
  EVENT_TYPE_OPTIONS,
  EventType
} from '../types';
import { get_audit_logs } from '../api-client';

function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({
    page: 1,
    page_size: 50
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_audit_logs(filters);
      setLogs(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US');
  };

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (value) => formatDateTime(String(value))
    },
    { 
      key: 'event_type', 
      header: 'Event Type',
      render: (value) => (
        <span style={{ 
          padding: '4px 8px', 
          background: 'var(--primary-light)', 
          color: 'var(--primary-color)',
          borderRadius: '4px',
          fontSize: '12px',
          fontWeight: '500'
        }}>
          {String(value)}
        </span>
      )
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'claim_id', 
      header: 'Claim ID',
      render: (value) => (
        <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>
          {String(value).substring(0, 8)}...
        </span>
      )
    },
    { key: 'user_id', header: 'User' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Trail</h1>
        <p className="page-subtitle">System activity and event logs</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Audit Logs</h2>
        </div>

        <div className="card-content">
          {error && (
            <div className="error-message">{error}</div>
          )}

          <div className="filters-section">
            <div className="filter-group">
              <label className="filter-label">Event Type</label>
              <select
                className="select"
                value={filters.event_type || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  event_type: e.target.value ? e.target.value as EventType : undefined,
                  page: 1
                }))}
              >
                <option value="">All</option>
                {EVENT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  date_from: e.target.value || undefined,
                  page: 1
                }))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  date_to: e.target.value || undefined,
                  page: 1
                }))}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Claim ID</label>
              <input
                type="text"
                className="input"
                value={filters.claim_id || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  claim_id: e.target.value || undefined,
                  page: 1
                }))}
                placeholder="Filter by claim..."
              />
            </div>

            <button 
              className="btn btn-secondary"
              onClick={() => setFilters({ page: 1, page_size: 50 })}
            >
              Clear Filters
            </button>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              Loading audit logs...
            </div>
          ) : (
            <DataTable
              data={logs}
              columns={columns}
              emptyMessage="No audit logs found"
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default AuditLogsPage;