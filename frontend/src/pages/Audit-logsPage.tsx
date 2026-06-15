import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_audit_logs, list_users } from '../api-client';
import type { AuditLogResponse, AuditLogListParams, UserResponse, EntityType } from '../types';
import { ENTITY_TYPE_OPTIONS, AUDIT_ACTION_OPTIONS } from '../types';

export default function AuditLogsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const entityTypeParam = searchParams.get('entity_type');
  const initialFilters: AuditLogListParams = {
    entity_type: ENTITY_TYPE_OPTIONS.includes(entityTypeParam as EntityType) ? (entityTypeParam as EntityType) : undefined,
    entity_id: searchParams.get('entity_id') || undefined,
    user_id: searchParams.get('user_id') || undefined
  };
  const [filters, setFilters] = useState<AuditLogListParams>(initialFilters);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsData, usersData] = await Promise.all([
        list_audit_logs({ ...filters, page, page_size: 50 }),
        list_users({ page_size: 100 })
      ]);
      setLogs(logsData.items);
      setTotal(logsData.total);
      setUsers(usersData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters, page]);

  const handleFilterChange = (key: keyof AuditLogListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };

  const getActionPill = (action: string) => {
    const colors: Record<string, string> = { create: 'green', update: 'blue', delete: 'red', merge: 'purple', export: 'orange' };
    return <span className={`pill ${colors[action] || 'gray'}`}>{action}</span>;
  };

  const navigateToEntity = (entityType: string, entityId: string) => {
    const routes: Record<string, string> = { student: '/students', attendance: '/attendance', class: '/classes', user: '/users', notification: '/notifications', report: '/reports' };
    navigate(`${routes[entityType] || '/'}/${entityId}`);
  };

  const columns: Column<AuditLogResponse>[] = [
    { key: 'created_at', header: 'Date', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'entity_type', header: 'Entity' },
    { key: 'action', header: 'Action', render: (v) => getActionPill(String(v)) },
    { key: 'user_name', header: 'User' },
    { key: 'entity_id', header: 'Entity ID', render: (_, row) => (
      <button className="btn btn-ghost btn-sm" onClick={() => navigateToEntity(row.entity_type, row.entity_id)}>
        {row.entity_id.slice(0, 8)}...
      </button>
    )}
  ];

  const totalPages = Math.ceil(total / 50);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      <div className="filters-bar">
        <select className="form-select" style={{ width: 150 }} value={filters.entity_type || ''} onChange={(e) => handleFilterChange('entity_type', e.target.value)}>
          <option value="">All Entities</option>
          {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="form-select" style={{ width: 150 }} value={filters.action || ''} onChange={(e) => handleFilterChange('action', e.target.value)}>
          <option value="">All Actions</option>
          {AUDIT_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="form-select" style={{ width: 200 }} value={filters.user_id || ''} onChange={(e) => handleFilterChange('user_id', e.target.value)}>
          <option value="">All Users</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
        </select>
        <input type="date" className="form-input" style={{ width: 160 }} value={filters.start_date || ''} onChange={(e) => handleFilterChange('start_date', e.target.value)} />
        <input type="date" className="form-input" style={{ width: 160 }} value={filters.end_date || ''} onChange={(e) => handleFilterChange('end_date', e.target.value)} />
      </div>

      <div className="card">
        <DataTable<AuditLogResponse>
          data={logs}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No audit logs found."
          onRowClick={(row) => setExpandedId(expandedId === row.id ? null : row.id)}
        />

        {expandedId && (
          <div style={{ padding: 16, background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', margin: 16 }}>
            <h4 style={{ marginBottom: 8 }}>Changes</h4>
            <pre style={{ fontSize: 12, overflow: 'auto', maxHeight: 200 }}>
              {JSON.stringify(logs.find(l => l.id === expandedId)?.changes, null, 2)}
            </pre>
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {logs.length} of {total} logs</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
              <span style={{ padding: '8px 12px' }}>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>→</button>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="toast error" onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}