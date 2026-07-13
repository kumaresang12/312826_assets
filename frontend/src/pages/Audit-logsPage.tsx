import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_audit_logs, get_current_user, get_employees } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, EmployeeResponse } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_count: 0, total_pages: 0 });
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    loadAuditLogs();
  }, [filters]);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const response = await get_audit_logs(filters);
      setAuditLogs(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await get_employees();
      setEmployees(response.data);
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  };

  const handleFilterChange = (key: keyof AuditLogListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const columns: Column<AuditLogResponse>[] = [
    { 
      key: 'entity_type', 
      header: 'Entity Type',
      render: (value) => (
        <span className="status-badge status-active">
          {String(value).toUpperCase()}
        </span>
      )
    },
    { key: 'entity_id', header: 'Entity ID' },
    { 
      key: 'action', 
      header: 'Action',
      render: (value) => (
        <span className={`action-badge action-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'changed_by_user', 
      header: 'Changed By',
      render: (value) => {
        const user = value as any;
        return user?.email || 'N/A';
      }
    },
    { 
      key: 'changed_at', 
      header: 'Changed At',
      render: (value) => new Date(String(value)).toLocaleString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      <div className="filters">
        <div className="filters-header">
          <span>Filters</span>
        </div>
        <div className="filters-content">
          <div className="form-group">
            <label className="form-label">Entity Type</label>
            <select
              className="form-select"
              value={filters.entity_type || ''}
              onChange={(e) => handleFilterChange('entity_type', e.target.value || undefined)}
            >
              <option value="">All Types</option>
              {ENTITY_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Action</label>
            <select
              className="form-select"
              value={filters.action || ''}
              onChange={(e) => handleFilterChange('action', e.target.value || undefined)}
            >
              <option value="">All Actions</option>
              {ACTION_OPTIONS.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Changed By</label>
            <select
              className="form-select"
              value={filters.changed_by || ''}
              onChange={(e) => handleFilterChange('changed_by', e.target.value || undefined)}
            >
              <option value="">All Users</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => handleFilterChange('date_from', e.target.value || undefined)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => handleFilterChange('date_to', e.target.value || undefined)}
            />
          </div>
        </div>
      </div>

      <DataTable
        data={auditLogs}
        columns={columns}
        loading={loading}
        emptyMessage="No audit logs found"
      />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total_count)} of {pagination.total_count} results
          </div>
          <div className="pagination-controls">
            <button
              onClick={() => handleFilterChange('page', pagination.page - 1)}
              disabled={pagination.page === 1}
              className="btn btn-secondary btn-sm"
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.total_pages}</span>
            <button
              onClick={() => handleFilterChange('page', pagination.page + 1)}
              disabled={pagination.page === pagination.total_pages}
              className="btn btn-secondary btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}