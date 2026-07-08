import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_audit_logs } from '../api-client'
import type { AuditLogResponse, AuditLogsParams } from '../types'
import type { Column } from '../components/DataTable'
import { ACTION_OPTIONS, ENTITY_TYPE_OPTIONS } from '../types'

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditLogsParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await get_audit_logs(filters);
      setLogs(data.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [filters]);

  const handleFilterChange = (field: keyof AuditLogsParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (value: AuditLogResponse[keyof AuditLogResponse]) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'action',
      header: 'Action',
      render: (value: AuditLogResponse[keyof AuditLogResponse]) => (
        <span className={`status-badge ${String(value) === 'DELETE' ? 'status-unpublished' : 
          String(value) === 'CREATE' ? 'status-published' : 'status-validated'}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID' },
    { key: 'ip_address', header: 'IP Address' },
    { key: 'user_agent', header: 'User Agent' },
    {
      key: 'details',
      header: 'Details',
      render: (value: AuditLogResponse[keyof AuditLogResponse]) => value ? JSON.stringify(value).substring(0, 50) + '...' : '-'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <p className="page-subtitle">Track all system activities and user actions</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Action</label>
          <select
            className="form-select"
            value={filters.action || ''}
            onChange={(e) => handleFilterChange('action', e.target.value)}
          >
            <option value="">All Actions</option>
            {ACTION_OPTIONS.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Entity Type</label>
          <select
            className="form-select"
            value={filters.entity_type || ''}
            onChange={(e) => handleFilterChange('entity_type', e.target.value)}
          >
            <option value="">All Types</option>
            {ENTITY_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">End Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Page Size</label>
          <select
            className="form-select"
            value={filters.page_size || 50}
            onChange={(e) => handleFilterChange('page_size', e.target.value)}
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <button 
          className="btn btn-secondary" 
          onClick={() => setFilters({})}
        >
          Clear Filters
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Activity Log</h2>
        </div>
        
        <DataTable
          data={logs}
          columns={columns}
          loading={loading}
          emptyMessage="No audit logs found"
        />
      </div>

      {toast && (
        <div className="toast toast-error">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}