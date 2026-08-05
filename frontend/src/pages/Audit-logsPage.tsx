import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_audit_logs } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AuditLogResponse, AuditLogListParams, EntityType, Action } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AuditLogListParams>({
    entity_type: undefined,
    action: undefined,
    start_date: '',
    end_date: '',
    page: 1,
    page_size: 50,
  });
  const [error, setError] = useState<string | null>(null);
  const loadLogs = async (params: AuditLogListParams) => {
    setLoading(true);
    try {
      const res = await list_audit_logs(params);
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadLogs(filters);
  }, [filters]);
  const handleEntityClick = (entityType: EntityType, entityId: string) => {
    if (entityType === 'VENDOR') {
      navigate(`/vendors/${entityId}`);
    }
  };
  const getActionPill = (action: Action) => {
    const styles: Record<Action, string> = {
      CREATE: 'pill-green',
      UPDATE: 'pill-blue',
      DELETE: 'pill-red',
      SUBMIT: 'pill-yellow',
      APPROVE: 'pill-green',
      REJECT: 'pill-red',
    };
    return <span className={`pill ${styles[action]}`}>{action}</span>;
  };
  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'action', header: 'Action', render: (v) => getActionPill(v as Action) },
    {
      key: 'entity_id',
      header: 'Entity ID',
      render: (v, row) => (
        <span className="link" onClick={() => handleEntityClick(row.entity_type, v as string)}>
          {(v as string).substring(0, 8)}...
        </span>
      ),
    },
    { key: 'actor_name', header: 'Actor' },
    { key: 'actor_role', header: 'Role' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select className="filter-select" value={filters.entity_type || ''} onChange={(e) => setFilters((prev) => ({ ...prev, entity_type: (e.target.value || undefined) as EntityType | undefined, page: 1 }))}>
            <option value="">All Types</option>
            {ENTITY_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Action</label>
          <select className="filter-select" value={filters.action || ''} onChange={(e) => setFilters((prev) => ({ ...prev, action: (e.target.value || undefined) as Action | undefined, page: 1 }))}>
            <option value="">All Actions</option>
            {ACTION_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input type="date" className="filter-input" value={filters.start_date || ''} onChange={(e) => setFilters((prev) => ({ ...prev, start_date: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input type="date" className="filter-input" value={filters.end_date || ''} onChange={(e) => setFilters((prev) => ({ ...prev, end_date: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {error ? (
        <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>
      ) : (
        <DataTable<AuditLogResponse> data={logs} columns={columns} keyField="id" loading={loading} emptyMessage="No audit logs match filters." />
      )}
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {logs.length} of {total} logs (Page {page} of {totalPages})</div>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}