import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_builds, list_pipelines } from '../api-client';
import type { BuildResponse, BuildListParams, PipelineResponse } from '../types';
import { BUILD_STATUS_OPTIONS } from '../types';
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return '< 1m';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}
export default function BuildsPage() {
  const navigate = useNavigate();
  const [builds, setBuilds] = useState<BuildResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BuildListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        list_builds({ ...filters, page, page_size: 20 }),
        list_pipelines({ page_size: 100 })
      ]);
      setBuilds(bRes.items);
      setTotalPages(bRes.total_pages);
      setTotal(bRes.total);
      setPipelines(pRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<BuildResponse>[] = [
    { key: 'build_number', header: '#' },
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'branch', header: 'Branch' },
    { key: 'commit_sha', header: 'Commit', render: v => v ? <span className="commit-sha" title={String(v)}>{String(v).slice(0, 7)}</span> : '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'created_at', header: 'Started', render: v => new Date(String(v)).toLocaleString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Builds</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.pipeline_id || ''} onChange={e => { setFilters(f => ({ ...f, pipeline_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Pipelines</option>
          {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as BuildListParams['status'] || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {BUILD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={builds}
              columns={columns}
              keyField="id"
              actions={(row) => (
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/builds/${row.id}`)}>View</button>
              )}
            />
            {builds.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {builds.length} of {total}</div>
                <div className="pagination-controls">
                  <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                  <span style={{ padding: '0 0.5rem', lineHeight: '32px' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}