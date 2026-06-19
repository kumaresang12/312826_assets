import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_executions, list_pipelines, cancel_execution } from '../api-client';
import type { ExecutionResponse, ExecutionListParams, ExecutionStatus, PipelineResponse } from '../types';
import { EXECUTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({
    pipeline_id: undefined,
    status: undefined,
    page: 1,
    page_size: 20
  });
  useEffect(() => {
    const loadPipelines = async () => {
      try {
        const res = await list_pipelines({ page_size: 100 });
        setPipelines(res.items);
      } catch (e) {
        console.error('Failed to load pipelines', e);
      }
    };
    loadPipelines();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_executions(filters);
      setExecutions(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async (id: string) => {
    setCancelling(id);
    try {
      await cancel_execution(id);
      showToast('Execution cancelled');
      loadData();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setCancelling(null);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusClass(String(v))}>{String(v)}</span> },
    { key: 'started_at', header: 'Started', render: (v) => formatDate(v as string) },
    { key: 'finished_at', header: 'Finished', render: (v) => formatDate(v as string | null) },
    { key: 'duration_seconds', header: 'Duration', render: (v) => v != null ? `${v}s` : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-row" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => navigate(`/executions/${row.id}`)} title="View">👁️</button>
          {(row.status === 'pending' || row.status === 'running') && (
            <button className="btn btn-sm btn-secondary" onClick={() => handleCancel(row.id)} disabled={cancelling === row.id} title="Cancel">
              {cancelling === row.id ? '...' : '⏹️'}
            </button>
          )}
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executions</h1>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.pipeline_id || ''}
          onChange={e => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Pipelines</option>
          {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: (e.target.value as ExecutionStatus) || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading executions...</div>
        ) : (
          <>
            <DataTable data={executions} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {executions.length} of {total} executions</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={executions.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}