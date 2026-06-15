import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client';
import type { PipelineResponse, PipelineCreate, PipelineListParams } from '../types';
import { PIPELINE_TYPE_OPTIONS, PIPELINE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PipelineListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editPipeline, setEditPipeline] = useState<PipelineResponse | null>(null);
  const [form, setForm] = useState<PipelineCreate>({ name: '', pipeline_type: 'analysis', timeout_seconds: 3600 });
  const [toast, setToast] = useState<string | null>(null);
  const [executing, setExecuting] = useState<string | null>(null);
  const loadPipelines = async (params: PipelineListParams) => {
    setLoading(true);
    try {
      const res = await list_pipelines(params);
      setPipelines(res.items);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadPipelines(filters); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_pipeline(form);
      setToast('Pipeline created');
      setModalOpen(false);
      setForm({ name: '', pipeline_type: 'analysis', timeout_seconds: 3600 });
      loadPipelines(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editPipeline) return;
    try {
      await update_pipeline(editPipeline.id, form);
      setToast('Pipeline updated');
      setEditPipeline(null);
      setModalOpen(false);
      loadPipelines(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try {
      await delete_pipeline(id);
      setToast('Pipeline deleted');
      loadPipelines(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleExecute = async (id: string) => {
    setExecuting(id);
    try {
      const exec = await execute_pipeline(id);
      setToast('Execution started');
      navigate(`/executions/${exec.id}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setExecuting(null); }
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'pipeline_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'stages', header: 'Stages', render: (_, row) => <span>{row.stages.length}</span> },
    { key: 'schedule', header: 'Schedule', render: v => <span>{v ? String(v) : '-'}</span> },
    { key: 'last_run_at', header: 'Last Run', render: v => <span>{v ? new Date(String(v)).toLocaleString() : '-'}</span> },
    { key: 'total_executions', header: 'Success Rate', render: (_, row) => <span>{row.total_executions > 0 ? `${((row.successful_executions / row.total_executions) * 100).toFixed(0)}%` : '-'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => handleExecute(row.id)} disabled={executing === row.id} title="Execute">
          {executing === row.id ? '...' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>}
        </button>
        <button className="action-btn" onClick={() => { setEditPipeline(row); setForm({ name: row.name, description: row.description || '', pipeline_type: row.pipeline_type, schedule: row.schedule, timeout_seconds: row.timeout_seconds }); setModalOpen(true); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Pipelines</h1><p className="page-subtitle">Manage data processing pipelines</p></div>
        <button className="btn btn-primary" onClick={() => { setEditPipeline(null); setForm({ name: '', pipeline_type: 'analysis', timeout_seconds: 3600 }); setModalOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Pipeline
        </button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search pipelines..." onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} /></div>
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.pipeline_type || ''} onChange={e => setFilters(f => ({ ...f, pipeline_type: e.target.value as PipelineListParams['pipeline_type'], page: 1 }))}><option value="">All Types</option>{PIPELINE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PipelineListParams['status'], page: 1 }))}><option value="">All Statuses</option>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={pipelines} columns={columns} loading={loading} onRowClick={row => navigate(`/pipelines/${row.id}`)} emptyMessage="No pipelines found" />
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {pipelines.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={pipelines.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editPipeline ? 'Edit Pipeline' : 'Create Pipeline'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Type *</label><select className="form-select" value={form.pipeline_type} onChange={e => setForm(f => ({ ...f, pipeline_type: e.target.value as PipelineCreate['pipeline_type'] }))}>{PIPELINE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Timeout (seconds)</label><input className="form-input" type="number" value={form.timeout_seconds || 3600} onChange={e => setForm(f => ({ ...f, timeout_seconds: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Schedule (cron)</label><input className="form-input" placeholder="0 0 * * *" value={form.schedule || ''} onChange={e => setForm(f => ({ ...f, schedule: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={editPipeline ? handleUpdate : handleCreate}>{editPipeline ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}