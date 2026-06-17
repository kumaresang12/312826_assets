import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_builds, list_pipelines, cancel_build } from '../api-client';
import type { BuildResponse, BuildListParams, PipelineResponse } from '../types';
import { BUILD_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(date: string | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function getStatusClass(status: string): string {
  const map: Record<string, string> = { pending: 'pill-pending', running: 'pill-running', success: 'pill-success', failed: 'pill-failed', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-gray';
}
export default function BuildsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [builds, setBuilds] = useState<BuildResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<BuildListParams>({ pipeline_id: searchParams.get('pipeline_id') || undefined, status: searchParams.get('status') as BuildListParams['status'] || undefined, page: 1, page_size: 20 });
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadPipelines = async () => {
      try {
        const res = await list_pipelines({ page_size: 100 });
        setPipelines(res.items);
      } catch (e) { console.error(e); }
    };
    loadPipelines();
  }, []);
  useEffect(() => { loadBuilds(); }, [filters]);
  const loadBuilds = async () => {
    setLoading(true);
    try {
      const res = await list_builds(filters);
      setBuilds(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async (build: BuildResponse) => {
    if (!window.confirm(`Cancel build ${build.build_number}?`)) return;
    setCancelling(build.id);
    try {
      const updated = await cancel_build(build.id);
      setBuilds(builds.map(b => b.id === updated.id ? updated : b));
      showToast('Build cancelled', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCancelling(null);
    }
  };
  const columns: Column<BuildResponse>[] = [
    { key: 'build_number', header: 'Build' },
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'branch', header: 'Branch' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'duration_seconds', header: 'Duration', render: (v) => formatDuration(v as number | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        {(row.status === 'pending' || row.status === 'running') && (
          <button className="btn-icon" title="Cancel" onClick={() => handleCancel(row)} disabled={cancelling === row.id}>
            {cancelling === row.id ? '⏳' : '⏹'}
          </button>
        )}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Builds</h1>
        <button className="btn btn-secondary" onClick={loadBuilds}>🔄 Refresh</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.pipeline_id || ''} onChange={e => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Pipelines</option>
          {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as BuildListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {BUILD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={builds} columns={columns} keyField="id" onRowClick={(row) => navigate(`/builds/${row.id}`)} />
            <div className="pagination">
              <div className="pagination-info">Showing {builds.length} of {total}</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}