import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';

function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({});

  const loadData = async (params: AuditLogListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_audit_logs(params);
      setAuditLogs(response.audit_logs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleExport = () => {
    setToast('Export functionality would be implemented with backend support');
  };

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Date/Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'entity_type',
      header: 'Entity Type',
      render: (value) => String(value)
    },
    {
      key: 'action',
      header: 'Action',
      render: (value) => String(value)
    },
    { key: 'user_name', header: 'User' },
    { key: 'entity_id', header: 'Entity ID' },
    { key: 'ip_address', header: 'IP Address' }
  ];

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => loadData(filters)}>
            Refresh
          </button>
          <button className="btn btn-secondary" onClick={handleExport}>
            Export
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select
            className="filter-input"
            value={filters.entity_type || ''}
            onChange={(e) => handleFilterChange('entity_type', e.target.value)}
          >
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select
            className="filter-input"
            value={filters.action || ''}
            onChange={(e) => handleFilterChange('action', e.target.value)}
          >
            <option value="">All</option>
            {ACTION_OPTIONS.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">User ID</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by user ID"
            value={filters.user_id || ''}
            onChange={(e) => handleFilterChange('user_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={auditLogs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found"
      />
    </div>
  );
}

export default AuditLogsPage;