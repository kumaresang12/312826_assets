import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client';
import { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PIPELINE_TYPE_OPTIONS, PIPELINE_STATUS_OPTIONS, PipelineType, PipelineStatus } from '../types';
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<PipelineListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editPipeline, setEditPipeline] = useState<PipelineResponse | null>(null);
  const [form, setForm] = useState<PipelineCreate>({ name: '', pipeline_type: 'data_ingestion' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => { loadPipelines(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadPipelines = async () => {
    setLoading(true);
    try { const res = await list_pipelines(filters); setPipelines(res.items); setTotal(res.total); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try {
      await create_pipeline(form);
      setShowModal(false);
      setForm({ name: '', pipeline_type: 'data_ingestion' });
      setToast({ message: 'Pipeline created successfully', type: 'success' });
      loadPipelines();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editPipeline) return;
    try {
      const updateData: PipelineUpdate = { name: form.name, description: form.description, steps: form.steps, schedule_cron: form.schedule_cron, timeout_seconds: form.timeout_seconds, retry_policy: form.retry_policy };
      await update_pipeline(editPipeline.id, updateData);
      setEditPipeline(null);
      setShowModal(false);
      setToast({ message: 'Pipeline updated successfully', type: 'success' });
      loadPipelines();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pipeline?')) return;
    try { await delete_pipeline(id); setToast({ message: 'Pipeline deleted successfully', type: 'success' }); loadPipelines(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleExecute = async (id: string) => {
    setActionLoading(id);
    try { const exec = await execute_pipeline(id); setToast({ message: 'Execution started', type: 'success' }); navigate(`/executions/${exec.id}`); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(null); }
  };
  const openEdit = (pipeline: PipelineResponse) => {
    setEditPipeline(pipeline);
    setForm({ name: pipeline.name, pipeline_type: pipeline.pipeline_type, description: pipeline.description || '', steps: pipeline.steps, schedule_cron: pipeline.schedule_cron, timeout_seconds: pipeline.timeout_seconds, retry_policy: pipeline.retry_policy });
    setShowModal(true);
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'pipeline_type', header: 'Type', render: (v) => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'schedule_cron', header: 'Schedule', render: (v) => v ? String(v) : '-' },
    { key: 'last_run_at', header: 'Last Run', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'total_executions', header: 'Executions', render: (v) => String(v ?? 0) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/pipelines/${row.id}`); }}>View</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleExecute(row.id); }} disabled={actionLoading === row.id}>{actionLoading === row.id ? '...' : '▶️'}</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Pipelines</h1><p className="page-subtitle">Manage data processing pipelines</p></div>
        <button className="btn btn-primary" onClick={() => { setEditPipeline(null); setForm({ name: '', pipeline_type: 'data_ingestion' }); setShowModal(true); }}>+ Add Pipeline</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search pipelines..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.pipeline_type || ''} onChange={(e) => setFilters({ ...filters, pipeline_type: e.target.value as PipelineType || undefined, page: 1 })}><option value="">All Types</option>{PIPELINE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PipelineStatus || undefined, page: 1 })}><option value="">All Status</option>{PIPELINE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={pipelines} columns={columns} loading={loading} emptyMessage="No pipelines found" />
        {total > filters.page_size! && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span style={{ padding: '8px 16px', color: 'var(--text-secondary)' }}>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page! >= Math.ceil(total / filters.page_size!)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editPipeline ? 'Edit Pipeline' : 'Create Pipeline'}</h3><button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              {!editPipeline && (<div className="form-group"><label className="form-label required">Type</label><select className="form-input" value={form.pipeline_type} onChange={(e) => setForm({ ...form, pipeline_type: e.target.value as PipelineType })}>{PIPELINE_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>)}
              <div className="form-group"><label className="form-label">Steps (JSON)</label><textarea className="form-input form-textarea" value={JSON.stringify(form.steps || [], null, 2)} onChange={(e) => { try { setForm({ ...form, steps: JSON.parse(e.target.value) }); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Schedule (Cron)</label><input className="form-input" placeholder="0 0 * * *" value={form.schedule_cron || ''} onChange={(e) => setForm({ ...form, schedule_cron: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Timeout (seconds)</label><input className="form-input" type="number" min="60" max="86400" value={form.timeout_seconds || 3600} onChange={(e) => setForm({ ...form, timeout_seconds: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editPipeline ? handleUpdate : handleCreate}>{editPipeline ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}