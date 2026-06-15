import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_workflow_executions, get_workflow } from '../api-client';
import type { WorkflowExecutionResponse, WorkflowExecutionListParams, WorkflowResponse } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkflowExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<WorkflowExecutionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<WorkflowExecutionListParams>({ page: 1, page_size: 20 });
  const [wfNames, setWfNames] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_workflow_executions(filters);
      setExecutions(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      const wfIds = [...new Set(res.items.map(e => e.workflow_id))];
      const wfPromises = wfIds.map(id => get_workflow(id).then(w => [id, w.name] as const).catch(() => [id, 'Unknown'] as const));
      const wfs = await Promise.all(wfPromises);
      setWfNames(Object.fromEntries(wfs));
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); setTimeout(() => setToast(null), 4000); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const columns: Column<WorkflowExecutionResponse>[] = [
    { key: 'workflow_id', header: 'Workflow', render: v => wfNames[String(v)] || String(v).slice(0, 8) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'current_step', header: 'Progress', render: (v, row) => `${v}/${row.total_steps}` },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/workflows/${row.workflow_id}`)} title="View Workflow">👁</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Workflow Executions</h1><p className="page-subtitle">{total} executions</p></div>
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
      </div>
      <div className="filters-bar">
        <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as WorkflowExecutionListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={executions} columns={columns} loading={loading} emptyMessage="No executions." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}