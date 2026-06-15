import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_executions, cancel_execution, list_pipelines } from '../api-client';
import type { ExecutionResponse, ExecutionListParams, PipelineResponse } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ExecutionListParams>({ page: 1, page_size: 20, status: searchParams.get('status') as ExecutionListParams['status'] || undefined, pipeline_id: searchParams.get('pipeline_id') || undefined });
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [e, p] = await Promise.all([list_executions(filters), list_pipelines({ page_size: 100 })]);
      setExecutions(e.items);
      setTotal(e.total);
      setPipelines(p.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCancel = async (id: string) => {
    setCancelling(id);
    try {
      await cancel_execution(id);
      setToast('Execution cancelled');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setCancelling(null); }
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'pipeline_name', header: 'Pipeline', render: (_, row) => <span style={{ fontWeight: 500, cursor: 'pointer' }} onClick={e => { e.stopPropagation(); navigate(`/pipelines/${row.pipeline_id}`); }}>{row.pipeline_name}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className="tag">{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (_, row) => <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="progress-bar" style={{ width: 80 }}><div className="progress-fill" style={{ width: `${row.progress_percent}%` }} /></div><span>{row.progress_percent}%</span></div> },
    { key: 'current_stage', header: 'Stage', render: v => v || '-' },
    { key: 'duration_ms', header: 'Duration', render: v => v ? `${(Number(v) / 1000).toFixed(1)}s` : '-' },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {(row.status === 'running' || row.status === 'pending') && <button className="action-btn danger" onClick={() => handleCancel(row.id)} disabled={cancelling === row.id} title="Cancel">{cancelling === row.id ? '...' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>}</button>}
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Executions</h1><p className="page-subtitle">Monitor pipeline execution history</p></div>
        <button className="btn btn-secondary" onClick={loadData}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>Refresh</button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Pipeline</label><select className="filter-input" value={filters.pipeline_id || ''} onChange={e => setFilters(f => ({ ...f, pipeline_id: e.target.value || undefined, page: 1 }))}><option value="">All Pipelines</option>{pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ExecutionListParams['status'] || undefined, page: 1 }))}><option value="">All Statuses</option>{EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Started After</label><input className="filter-input" type="datetime-local" onChange={e => setFilters(f => ({ ...f, started_after: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))} /></div>
        <div className="filter-group"><label className="filter-label">Started Before</label><input className="filter-input" type="datetime-local" onChange={e => setFilters(f => ({ ...f, started_before: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))} /></div>
      </div>
      <div className="card">
        <DataTable data={executions} columns={columns} loading={loading} onRowClick={row => navigate(`/executions/${row.id}`)} emptyMessage="No executions found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {executions.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={executions.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}