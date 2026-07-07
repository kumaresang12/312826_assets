import React, { useState, useEffect } from 'react';
import { get_audit_logs, get_users } from '../api-client';
import DataTable from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, UserResponse } from '../types';

const RESOURCE_TYPE_OPTIONS = ['User', 'Profile', 'Course', 'EnrollmentRequest', 'Enrollment'];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({});

  useEffect(() => {
    loadLogs();
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const response = await get_audit_logs(filters);
      setLogs(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await get_users();
      setUsers(response.items);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const columns = [
    { key: 'timestamp' as keyof AuditLogResponse, header: 'Timestamp' },
    { key: 'user_email' as keyof AuditLogResponse, header: 'User' },
    { key: 'action' as keyof AuditLogResponse, header: 'Action' },
    { key: 'resource_type' as keyof AuditLogResponse, header: 'Resource Type' },
    { key: 'resource_id' as keyof AuditLogResponse, header: 'Resource ID' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">User</label>
              <select
                className="form-select"
                value={filters.user_id || ''}
                onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
              >
                <option value="">All Users</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Action</label>
              <input
                type="text"
                className="form-input"
                value={filters.action || ''}
                onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                placeholder="Filter by action..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Resource Type</label>
              <select
                className="form-select"
                value={filters.resource_type || ''}
                onChange={(e) => setFilters({ ...filters, resource_type: e.target.value || undefined })}
              >
                <option value="">All Types</option>
                {RESOURCE_TYPE_OPTIONS.map(type => (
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
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.end_date || ''}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              />
            </div>
          </div>

          <DataTable
            data={logs}
            columns={columns}
            loading={loading}
            emptyMessage="No audit logs found"
          />
        </div>
      </div>
    </div>
  );
}