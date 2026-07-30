import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_activity_logs } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ActivityLogResponse, ActivityLogListParams, EntityType, Action } from '../types';
import { ENTITY_TYPE_OPTIONS, ACTION_OPTIONS } from '../types';
export default function ActivityLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<ActivityLogResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<ActivityLogListParams>({ page: 1, page_size: 20 });
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const loadLogs = useCallback(async (params: ActivityLogListParams) => {
    setLoading(true);
    try {
      const data = await list_activity_logs(params);
      setLogs(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadLogs(filters); }, [filters, loadLogs]);
  const handleFilterChange = (key: keyof ActivityLogListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const clearFilters = () => {
    setFilters({ page: 1, page_size: 20 });
  };
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };
  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const renderChanges = (changes: Record<string, unknown> | null) => {
    if (!changes) return '-';
    const entries = Object.entries(changes);
    if (entries.length === 0) return '-';
    return (
      <div className="changes-display">
        {entries.slice(0, 3).map(([key, value]) => {
          const val = value as { old?: unknown; new?: unknown } | unknown;
          if (typeof val === 'object' && val !== null && 'old' in val && 'new' in val) {
            return (
              <div key={key} className="change-item">
                <strong>{key}:</strong> <span className="old-value">{String((val as {old: unknown}).old)}</span> → <span className="new-value">{String((val as {new: unknown}).new)}</span>
              </div>
            );
          }
          return <div key={key} className="change-item"><strong>{key}:</strong> {String(val)}</div>;
        })}
        {entries.length > 3 && <div className="change-item">...and {entries.length - 3} more</div>}
      </div>
    );
  };
  const columns: Column<ActivityLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: (v) => formatDateTime(String(v)) },
    { key: 'action', header: 'Action', render: (v) => <span className={`action-pill ${v}`}>{String(v)}</span> },
    { key: 'entity_type', header: 'Entity Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'entity_name', header: 'Entity Name', render: (_, row) => <span className="clickable" onClick={() => row.entity_type === 'student' && navigate(`/students/${row.entity_id}`)}>{row.entity_name}</span> },
    { key: 'changes', header: 'Changes', render: (v) => renderChanges(v as Record<string, unknown> | null) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Activity Log</h1>
        <p className="page-subtitle">Audit trail of all system actions</p>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Entity Type</label>
          <select value={filters.entity_type || ''} onChange={e => handleFilterChange('entity_type', e.target.value)}>
            <option value="">All</option>
            {ENTITY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Action</label>
          <select value={filters.action || ''} onChange={e => handleFilterChange('action', e.target.value)}>
            <option value="">All</option>
            {ACTION_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
        <button className="btn btn-secondary" onClick={clearFilters}>Clear</button>
      </div>
      <DataTable data={logs} columns={columns} loading={loading} emptyMessage="No activity logs found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {logs.length} of {total} logs</div>
          <div className="pagination-controls">
            <button disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const page = i + 1;
              return <button key={page} className={filters.page === page ? 'active' : ''} onClick={() => handlePageChange(page)}>{page}</button>;
            })}
            {totalPages > 5 && <span>...</span>}
            <button disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}