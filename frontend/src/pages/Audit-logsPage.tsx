import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_audit_logs } from '../api-client';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
import type { AuditLog, AuditLogListParams, EntityType, Action } from '../types';
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'error' } | null>(null);
  const [filters, setFilters] = useState<AuditLogListParams>({ page: 1, page_size: 20 });
  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await list_audit_logs(filters);
      setLogs(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadLogs(); }, [filters]);
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();
  const getActionPill = (action: Action) => {
    const map: Record<Action, string> = { CREATE: 'pill-green', UPDATE: 'pill-blue', DELETE: 'pill-red', APPROVE: 'pill-green', REJECT: 'pill-red', TRIGGER: 'pill-purple' };
    return <span className={`pill ${map[action]}`}>{action}</span>;
  };
  const getEntityPill = (entity: EntityType) => {
    const map: Record<EntityType, string> = { SYNC_JOB: 'pill-blue', EXCEPTION: 'pill-orange', PRODUCT: 'pill-teal', INVENTORY: 'pill-purple' };
    return <span className={`pill ${map[entity]}`}>{entity.replace('_', ' ')}</span>;
  };
  const columns: Column<AuditLog>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => formatDate(v as string) },
    { key: 'entity_type', header: 'Entity', render: (v) => getEntityPill(v as EntityType) },
    { key: 'action', header: 'Action', render: (v) => getActionPill(v as Action) },
    { key: 'entity_id', header: 'Entity ID', render: (v) => <span style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{String(v).substring(0, 8)}...</span> },
    { key: 'performed_by', header: 'Performed By' },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="filter-select" value={filters.entity_type || ''} onChange={(e) => setFilters({ ...filters, entity_type: (e.target.value as EntityType) || undefined, page: 1 })}>
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="filter-select" value={filters.action || ''} onChange={(e) => setFilters({ ...filters, action: (e.target.value as Action) || undefined, page: 1 })}>
            <option value="">All</option>
            {ACTION_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input type="date" className="filter-input" value={filters.start_date || ''} onChange={(e) => setFilters({ ...filters, start_date: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input type="date" className="filter-input" value={filters.end_date || ''} onChange={(e) => setFilters({ ...filters, end_date: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      <div className="card">
        <DataTable<AuditLog>
          data={logs}
          columns={columns}
          loading={loading}
          onRowClick={(log) => navigate(`/audit-logs/${log.id}`)}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {logs.length} of {total} logs</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}