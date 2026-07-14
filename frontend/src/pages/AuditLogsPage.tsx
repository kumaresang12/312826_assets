import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, AuditEventType, AuditEntityType } from '../types';
import { AUDIT_EVENT_TYPE_OPTIONS } from '../types';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadLogs = async (params: AuditLogListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_audit_logs(params);
      setLogs(response.logs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleExport = () => {
    if (logs.length === 0) {
      setToast('No data to export');
      return;
    }

    const csvHeaders = ['Timestamp', 'Event Type', 'Entity Type', 'Entity ID', 'IP Address', 'User Agent'];
    const csvRows = logs.map(log => [
      log.timestamp,
      log.event_type,
      log.entity_type,
      log.entity_id,
      log.ip_address || '',
      log.user_agent || ''
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setToast('Audit logs exported successfully');
  };

  const formatRelativeTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const columns: Column<AuditLogResponse>[] = [
    { 
      key: 'timestamp', 
      header: 'Timestamp',
      render: (value) => (
        <span title={new Date(value as string).toLocaleString()}>
          {formatRelativeTime(value as string)}
        </span>
      )
    },
    { key: 'event_type', header: 'Event Type' },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'entity_id', header: 'Entity ID' },
    { 
      key: 'ip_address', 
      header: 'IP Address',
      render: (value) => value ? String(value) : '-'
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
        <button
          onClick={handleExport}
          className="btn btn-primary"
        >
          Export CSV
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Event Type</label>
          <select
            className="filter-select"
            value={filters.event_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, event_type: e.target.value as AuditEventType || undefined }))}
          >
            <option value="">All Events</option>
            {AUDIT_EVENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="datetime-local"
            className="filter-input"
            value={filters.start_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, start_date: e.target.value || undefined }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="datetime-local"
            className="filter-input"
            value={filters.end_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, end_date: e.target.value || undefined }))}
          />
        </div>
        
        <button
          onClick={() => loadLogs(filters)}
          className="btn btn-icon"
          title="Refresh"
          style={{ marginTop: '1.25rem' }}
        >
          🔄
        </button>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No audit events found"
      />

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}