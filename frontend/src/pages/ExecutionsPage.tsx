import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_executions, list_pipelines, cancel_execution } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import type { Execution, ExecutionListParams, Pipeline, ExecutionStatus } from '../types';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({ pipeline_id: undefined, status: undefined });
  const [cancelling, setCancelling] = useState<string | null>(null);
  useEffect(() => {
    const loadPipelines = async () => {
      try {
        const res = await list_pipelines({ page_size: 100 });
        setPipelines(res.items);
      } catch (_) {}
    };
    loadPipelines();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_executions({ ...filters, page, page_size: 20 });
        setExecutions(res.items);
        setTotal(res.total);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCancel = async (id: string) => {
    if (!window.confirm('Cancel this execution?')) return;
    setCancelling(id);
    try {
      const updated = await cancel_execution(id);
      setExecutions(prev => prev.map(e => e.id === id ? updated : e));
      showToast('Execution cancelled');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setCancelling(null);
    }
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { running: 'pill-blue', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const formatDuration = (sec: number | null) => {
    if (sec === null) return '-';
    if (sec >= 60) return `${Math.floor(sec / 60)}m ${sec % 60}s`;
    return `${sec}s`;
  };
  const columns: Column<Execution>[] = [
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'started_at', header: 'Started', render: v => new Date(String(v)).toLocaleString() },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'records_processed', header: 'Processed', render: v => Number(v).toLocaleString() },
    { key: 'records_failed', header: 'Failed', render: v => Number(v).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.pipeline_id || ''} onChange={e => setFilters(f => ({ ...f, pipeline_id: e.target.value || undefined }))}>
          <option value="">All Pipelines</option>
          {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ExecutionStatus) || undefined }))}>
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <>
            <DataTable data={executions} columns={columns} actions={row => (
              <div className="actions">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${row.id}`)}>View</button>
                {row.status === 'running' && (
                  <button className="btn btn-sm btn-danger" onClick={() => handleCancel(row.id)} disabled={cancelling === row.id}>{cancelling === row.id ? 'Cancelling...' : 'Cancel'}</button>
                )}
              </div>
            )} />
            {total > 20 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-sm btn-secondary" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}