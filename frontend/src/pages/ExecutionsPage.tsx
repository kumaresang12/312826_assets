import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_executions, list_pipelines } from '../api-client';
import type { PipelineExecutionResponse, ExecutionListParams, PipelineResponse, ExecutionStatus } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<PipelineExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ExecutionListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'error' } | null>(null);
  const showToast = (message: string) => { setToast({ message, type: 'error' }); setTimeout(() => setToast(null), 4000); };
  const loadData = async (params: ExecutionListParams) => {
    setLoading(true);
    try { const [res, pRes] = await Promise.all([list_executions(params), list_pipelines({ page_size: 100 })]); setExecutions(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); setPipelines(pRes.items); }
    catch (e) { showToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const formatDuration = (ms: number | null) => { if (!ms) return '-'; if (ms < 1000) return `${ms}ms`; if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`; return `${(ms / 60000).toFixed(1)}m`; };
  const columns: Column<PipelineExecutionResponse>[] = [
    { key: 'pipeline_name', header: 'Pipeline', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'document_filename', header: 'Document' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}><span className="status-dot" />{String(v)}</span> },
    { key: 'current_step', header: 'Progress', render: (v, row) => v !== null ? `${v}/${row.total_steps}` : `0/${row.total_steps}` },
    { key: 'duration_ms', header: 'Duration', render: (v) => formatDuration(v as number | null) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" title="View" onClick={() => navigate(`/executions/${row.id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header"><h1>Executions</h1><p>Monitor pipeline execution history</p></div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Status</label><select className="input select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ExecutionStatus || undefined, page: 1 })}><option value="">All</option>{EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Pipeline</label><select className="input select" value={filters.pipeline_id || ''} onChange={e => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}><option value="">All Pipelines</option>{pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </div>
      <DataTable data={executions} columns={columns} loading={loading} emptyMessage="No executions found." />
      {totalPages > 1 && <div className="pagination"><span className="pagination-info">Showing {executions.length} of {total}</span><div className="pagination-buttons"><button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button><button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button></div></div>}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}