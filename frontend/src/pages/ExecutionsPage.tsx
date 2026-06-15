import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_executions, cancel_execution, list_pipelines } from '../api-client';
import { ExecutionResponse, ExecutionListParams, EXECUTION_STATUS_OPTIONS, ExecutionStatus, PipelineResponse } from '../types';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<ExecutionListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { loadPipelines(); }, []);
  useEffect(() => { loadExecutions(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadPipelines = async () => { try { const res = await list_pipelines({ page_size: 100 }); setPipelines(res.items); } catch {} };
  const loadExecutions = async () => {
    setLoading(true);
    try { const res = await list_executions(filters); setExecutions(res.items); setTotal(res.total); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleCancel = async (id: string) => {
    setActionLoading(id);
    try { await cancel_execution(id); setToast({ message: 'Execution cancelled', type: 'success' }); loadExecutions(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'pipeline_name', header: 'Pipeline', render: (_, row) => <strong>{row.pipeline_name}</strong> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`priority-${v}`}>{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div className="progress-bar" style={{ width: '80px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div><span>{String(v)}%</span></div>) },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'duration_ms', header: 'Duration', render: (v) => v ? `${(Number(v) / 1000).toFixed(1)}s` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/executions/${row.id}`); }}>View</button>
        {(row.status === 'running' || row.status === 'pending') && (
          <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleCancel(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '⏹️'}</button>
        )}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Executions</h1><p className="page-subtitle">Monitor pipeline executions</p></div></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Pipeline</label><select className="input" value={filters.pipeline_id || ''} onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}><option value="">All Pipelines</option>{pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as ExecutionStatus || undefined, page: 1 })}><option value="">All Status</option>{EXECUTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Started After</label><input className="input" type="date" value={filters.started_after?.slice(0, 10) || ''} onChange={(e) => setFilters({ ...filters, started_after: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Started Before</label><input className="input" type="date" value={filters.started_before?.slice(0, 10) || ''} onChange={(e) => setFilters({ ...filters, started_before: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 })} /></div>
        </div>
        <DataTable data={executions} columns={columns} loading={loading} emptyMessage="No executions found" />
        {total > filters.page_size! && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}