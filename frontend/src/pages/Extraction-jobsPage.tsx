import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_extraction_jobs, cancel_extraction_job, list_agents, get_document } from '../api-client';
import type { ExtractionJobResponse, ExtractionJobListParams, AgentResponse, DocumentResponse } from '../types';
import { EXTRACTION_JOB_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExtractionJobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<ExtractionJobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ExtractionJobListParams>({ page: 1, page_size: 20 });
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [docNames, setDocNames] = useState<Record<string, string>>({});
  const [agentNames, setAgentNames] = useState<Record<string, string>>({});
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_extraction_jobs(filters);
      setJobs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      const docIds = [...new Set(res.items.map(j => j.document_id))];
      const agentIds = [...new Set(res.items.filter(j => j.agent_id).map(j => j.agent_id!))];
      const docPromises = docIds.map(id => get_document(id).then(d => [id, d.filename] as const).catch(() => [id, 'Unknown'] as const));
      const docs = await Promise.all(docPromises);
      setDocNames(Object.fromEntries(docs));
      const agentMap: Record<string, string> = {};
      agents.forEach(a => { agentMap[a.id] = a.name; });
      agentIds.forEach(id => { if (!agentMap[id]) agentMap[id] = 'Unknown'; });
      setAgentNames(agentMap);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    list_agents().then(r => setAgents(r.items)).catch(() => {});
  }, []);
  useEffect(() => { loadData(); }, [filters, agents]);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleCancel = async (job: ExtractionJobResponse) => {
    if (!window.confirm('Cancel this extraction job?')) return;
    setCancelling(job.id);
    try {
      await cancel_extraction_job(job.id);
      showToast('success', 'Job cancelled');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setCancelling(null); }
  };
  const columns: Column<ExtractionJobResponse>[] = [
    { key: 'document_id', header: 'Document', render: v => docNames[String(v)] || String(v).slice(0, 8) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div className="progress-bar" style={{ width: 80 }}><div className={`progress-fill ${row.status === 'running' ? 'running' : ''}`} style={{ width: `${v}%` }} /></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'agent_id', header: 'Agent', render: v => v ? (agentNames[String(v)] || 'Unknown') : '—' },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/extraction-jobs/${row.id}`)} title="View">👁</button>
        {(row.status === 'queued' || row.status === 'running') && (
          <button className="btn btn-ghost btn-icon" onClick={() => handleCancel(row)} disabled={cancelling === row.id} title="Cancel">{cancelling === row.id ? '⏳' : '⏹'}</button>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Extraction Jobs</h1>
          <p className="page-subtitle">{total} jobs total</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="filters-bar">
        <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ExtractionJobListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {EXTRACTION_JOB_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.agent_id || ''} onChange={e => setFilters(f => ({ ...f, agent_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Agents</option>
          {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      <DataTable data={jobs} columns={columns} loading={loading} emptyMessage="No extraction jobs found." onRowClick={row => navigate(`/extraction-jobs/${row.id}`)} />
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