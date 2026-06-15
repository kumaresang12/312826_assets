import { useEffect, useState } from 'react';
import { list_audit_logs } from '../api-client';
import type { AuditLogResponse, AuditLogListParams } from '../types';
import DataTable from '../components/DataTable';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_audit_logs(filters);
      setLogs(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const columns = [
    { key: 'id' as keyof AuditLogResponse, header: 'ID' },
    { key: 'entity_type' as keyof AuditLogResponse, header: 'Entity Type' },
    { key: 'entity_id' as keyof AuditLogResponse, header: 'Entity ID' },
    { key: 'action' as keyof AuditLogResponse, header: 'Action' },
    { key: 'performed_by' as keyof AuditLogResponse, header: 'Performed By' },
    { key: 'performed_at' as keyof AuditLogResponse, header: 'Performed At' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Audit Logs</h1>
      </div>
      <div className="filters">
        <select value={filters.entity_type || ''} onChange={e => setFilters({ ...filters, entity_type: e.target.value as AuditLogListParams['entity_type'] || undefined })}>
          <option value="">All Entity Types</option>
          <option value="LOAN_APPLICATION">LOAN_APPLICATION</option>
          <option value="APPROVAL_WORKFLOW">APPROVAL_WORKFLOW</option>
          <option value="DISBURSEMENT">DISBURSEMENT</option>
          <option value="EMI_PAYMENT">EMI_PAYMENT</option>
          <option value="CUSTOMER">CUSTOMER</option>
        </select>
        <input placeholder="Entity ID" value={filters.entity_id || ''} onChange={e => setFilters({ ...filters, entity_id: e.target.value })} />
        <select value={filters.action || ''} onChange={e => setFilters({ ...filters, action: e.target.value as AuditLogListParams['action'] || undefined })}>
          <option value="">All Actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="STATUS_CHANGE">STATUS_CHANGE</option>
          <option value="APPROVAL">APPROVAL</option>
          <option value="REJECTION">REJECTION</option>
        </select>
      </div>
      {logs.length === 0 ? <p>No audit logs found.</p> : (
        <DataTable data={logs} columns={columns} />
      )}
    </div>
  );
}