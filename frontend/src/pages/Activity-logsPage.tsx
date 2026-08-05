import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_activity_logs } from '../api-client';
import type { ActivityLogResponse, ActivityLogListParams } from '../types';
import { ACTION_TYPE_OPTIONS } from '../types';
const formatDateTime = (d: string) => { const dt = new Date(d); return `${String(dt.getMonth()+1).padStart(2,'0')}/${String(dt.getDate()).padStart(2,'0')}/${dt.getFullYear()} ${dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`; };
export default function ActivityLogsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ActivityLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ActivityLogListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = useCallback(async (params: ActivityLogListParams) => {
    setLoading(true);
    try {
      const res = await list_activity_logs(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<ActivityLogResponse>[] = [
    { key: 'created_at', header: 'Timestamp', render: v => formatDateTime(String(v)) },
    { key: 'action_type', header: 'Action', render: v => <span className="status-pill status-pending">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'performer_name', header: 'Performed By' },
    { key: 'request_number', header: 'Request #' },
    { key: 'description', header: 'Description' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Activity Logs</h1>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Action Type</label>
            <select className="filter-select" value={filters.action_type || ''} onChange={e => setFilters(f => ({ ...f, action_type: e.target.value as typeof f.action_type || undefined, page: 1 }))}>
              <option value="">All</option>
              {ACTION_TYPE_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>From Date</label>
            <input type="datetime-local" className="filter-input" value={filters.from_date || ''} onChange={e => setFilters(f => ({ ...f, from_date: e.target.value || undefined, page: 1 }))} />
          </div>
          <div className="filter-group">
            <label>To Date</label>
            <input type="datetime-local" className="filter-input" value={filters.to_date || ''} onChange={e => setFilters(f => ({ ...f, to_date: e.target.value || undefined, page: 1 }))} />
          </div>
        </div>
        <DataTable<ActivityLogResponse>
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No activity logs found."
          actions={(row) => (
            <div className="actions">
              <button className="action-btn" title="View Request" onClick={() => navigate(`/requests/${row.travel_request_id}`)}>👁</button>
            </div>
          )}
        />
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}