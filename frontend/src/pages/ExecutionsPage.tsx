import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_executions, list_pipelines, cancel_execution, retry_execution } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Execution, ExecutionListParams, Pipeline } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
function getStatusClass(status: string): string {
  const map: Record<string, string> = { running: 'pill-running', completed: 'pill-completed', failed: 'pill-failed', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-info';
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 1) return '< 1s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Execution[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({ status: searchParams.get('status') || '', pipeline_id: '', search: '', page: 1, page_size: 20 });
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: ExecutionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, pipelineRes] = await Promise.all([list_executions(p), list_pipelines({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setPipelines(pipelineRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCancel = async (item: Execution) => {
    if (!window.confirm('Cancel this execution?')) return;
    setActionPending(item.id);
    try {
      const updated = await cancel_execution(item.id);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setToast('Execution cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleRetry = async (item: Execution) => {
    setActionPending(item.id);
    try {
      await retry_execution(item.id);
      setToast('Retry started');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const columns: Column<Execution>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusClass(v as string)}`}>{v}</span> },
    { key: 'started_at', header: 'Started', render: v => new Date(v as string).toLocaleString() },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'records_loaded', header: 'Loaded', render: v => (v as number).toLocaleString() },
    { key: 'records_failed', header: 'Failed', render: v => <span style={{ color: (v as number) > 0 ? 'var(--color-error)' : 'inherit' }}>{v}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search executions..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.pipeline_id} onChange={e => setFilters({ ...filters, pipeline_id: e.target.value, page: 1 })}>
            <option value="">All Pipelines</option>
            {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All Statuses</option>
            {EXECUTION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div style={{ color: 'var(--color-error)' }}>{error}</div> : (
          <>
            <DataTable data={items} columns={columns} onRowClick={row => navigate(`/executions/${row.id}`)} actions={row => (
              <div className="actions">
                {row.status === 'running' && <button className="btn-icon" title="Cancel" onClick={() => handleCancel(row)} disabled={actionPending === row.id}>{actionPending === row.id ? '⏳' : '⏹️'}</button>}
                {row.status === 'failed' && <button className="btn-icon" title="Retry" onClick={() => handleRetry(row)} disabled={actionPending === row.id}>{actionPending === row.id ? '⏳' : '🔄'}</button>}
                <button className="btn-icon" title="View" onClick={() => navigate(`/executions/${row.id}`)}>👁️</button>
              </div>
            )} />
            {total > 0 && <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Showing {items.length} of {total} executions</div>}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}