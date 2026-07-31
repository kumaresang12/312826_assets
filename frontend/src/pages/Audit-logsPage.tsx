import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_admin_session, get_audit_logs } from '../api-client';
import type { AuditLogResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const checkSession = async () => {
      try {
        const session = await get_admin_session();
        setAuthenticated(session.authenticated);
        if (!session.authenticated) {
          navigate('/admin');
        }
      } catch {
        navigate('/admin');
      } finally {
        setChecking(false);
      }
    };
    checkSession();
  }, [navigate]);
  useEffect(() => {
    if (authenticated) {
      const loadLogs = async () => {
        try {
          const data = await get_audit_logs(50);
          setLogs(data.items);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadLogs();
    }
  }, [authenticated]);
  const getActionBadge = (action: AuditLogResponse['action_type']) => {
    const badges: Record<string, string> = {
      create: 'badge-success',
      update: 'badge-info',
      delete: 'badge-danger',
      bulk_import: 'badge-purple',
      login: 'badge-gray',
      logout: 'badge-gray',
    };
    return badges[action] || 'badge-gray';
  };
  const columns: Column<AuditLogResponse>[] = [
    {
      key: 'created_at',
      header: 'Time',
      render: (v) => new Date(v as string).toLocaleString(),
    },
    {
      key: 'action_type',
      header: 'Action',
      render: (v) => <span className={`badge ${getActionBadge(v as AuditLogResponse['action_type'])}`}>{v as string}</span>,
    },
    { key: 'entity_type', header: 'Entity' },
    { key: 'entity_name', header: 'Name', render: (v) => (v as string) || '—' },
    { key: 'ip_address', header: 'IP Address' },
  ];
  if (checking) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}><span className="loading-spinner"></span></div>;
  }
  if (!authenticated) {
    return null;
  }
  return (
    <div>
      <div className="admin-header">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">Recent admin actions (last 50)</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/admin')}>← Back to Admin</button>
      </div>
      <div className="card">
        {error && <div className="error-message">{error}</div>}
        <DataTable<AuditLogResponse> data={logs} columns={columns} loading={loading} />
      </div>
    </div>
  );
}