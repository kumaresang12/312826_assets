import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_pipelines, list_environments, create_pipeline, update_pipeline, delete_pipeline, trigger_pipeline } from '../api-client';
import type { PipelineResponse, PipelineListParams, PipelineCreate, PipelineUpdate, EnvironmentResponse } from '../types';
import { PIPELINE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(date: string | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleString();
}
function getStatusClass(status: string): string {
  const map: Record<string, string> = { active: 'pill-active', inactive: 'pill-inactive', failed: 'pill-failed', running: 'pill-running' };
  return map[status] || 'pill-gray';
}
export default function PipelinesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<PipelineListParams>({ search: '', status: searchParams.get('status') as PipelineListParams['status'] || undefined, environment_id: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState<PipelineResponse | null>(null);
  const [triggeringPipeline, setTriggeringPipeline] = useState<PipelineResponse | null>(null);
  const [form, setForm] = useState<PipelineCreate>({ name: '', description: '', repository_url: '', branch: 'main', build_command: 'npm run build', test_command: 'npm test', environment_id: '', auto_deploy: false });
  const [triggerForm, setTriggerForm] = useState({ branch: '', parameters: '{}' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadEnvs = async () => {
      try {
        const res = await list_environments({ page_size: 100 });
        setEnvironments(res.items);
      } catch (e) { console.error(e); }
    };
    loadEnvs();
  }, []);
  useEffect(() => {
    loadPipelines();
  }, [filters]);
  const loadPipelines = async () => {
    setLoading(true);
    try {
      const res = await list_pipelines(filters);
      setPipelines(res.items);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300);
    setDebounce(t);
  };
  const openCreateModal = () => {
    setEditingPipeline(null);
    setForm({ name: '', description: '', repository_url: '', branch: 'main', build_command: 'npm run build', test_command: 'npm test', environment_id: environments[0]?.id || '', auto_deploy: false });
    setShowModal(true);
  };
  const openEditModal = (pipeline: PipelineResponse) => {
    setEditingPipeline(pipeline);
    setForm({ name: pipeline.name, description: pipeline.description || '', repository_url: pipeline.repository_url, branch: pipeline.branch, build_command: pipeline.build_command, test_command: pipeline.test_command, environment_id: pipeline.environment_id, auto_deploy: pipeline.auto_deploy });
    setShowModal(true);
  };
  const openTriggerModal = (pipeline: PipelineResponse) => {
    setTriggeringPipeline(pipeline);
    setTriggerForm({ branch: pipeline.branch, parameters: '{}' });
    setShowTriggerModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingPipeline) {
        const updated = await update_pipeline(editingPipeline.id, form as PipelineUpdate);
        setPipelines(pipelines.map(p => p.id === updated.id ? updated : p));
        showToast('Pipeline updated', 'success');
      } else {
        const created = await create_pipeline(form);
        setPipelines([created, ...pipelines]);
        showToast('Pipeline created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleTrigger = async () => {
    if (!triggeringPipeline) return;
    setSaving(true);
    try {
      let params: Record<string, string> = {};
      try { params = JSON.parse(triggerForm.parameters); } catch { params = {}; }
      await trigger_pipeline(triggeringPipeline.id, { branch: triggerForm.branch || undefined, parameters: Object.keys(params).length > 0 ? params : undefined });
      showToast('Build triggered', 'success');
      setShowTriggerModal(false);
      loadPipelines();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (pipeline: PipelineResponse) => {
    if (!window.confirm(`Delete pipeline "${pipeline.name}"?`)) return;
    try {
      await delete_pipeline(pipeline.id);
      setPipelines(pipelines.filter(p => p.id !== pipeline.id));
      showToast('Pipeline deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'branch', header: 'Branch' },
    { key: 'environment_name', header: 'Environment' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'last_run_at', header: 'Last Run', render: (v) => formatDate(v as string | null) },
    { key: 'success_rate', header: 'Success Rate', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn-icon" title="Trigger" onClick={() => openTriggerModal(row)}>▶</button>
        <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pipelines</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Pipeline</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search pipelines..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PipelineListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.environment_id || ''} onChange={e => setFilters({ ...filters, environment_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Environments</option>
          {environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={pipelines} columns={columns} keyField="id" onRowClick={(row) => navigate(`/pipelines/${row.id}`)} />
            <div className="pagination">
              <div className="pagination-info">Showing {pipelines.length} of {total}</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPipeline ? 'Edit Pipeline' : 'Create Pipeline'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL <span className="required">*</span></label>
                <input className="form-input" value={form.repository_url} onChange={e => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Branch <span className="required">*</span></label>
                <input className="form-input" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Build Command</label>
                <input className="form-input" value={form.build_command} onChange={e => setForm({ ...form, build_command: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Command</label>
                <input className="form-input" value={form.test_command} onChange={e => setForm({ ...form, test_command: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Environment <span className="required">*</span></label>
                <select className="form-select" value={form.environment_id} onChange={e => setForm({ ...form, environment_id: e.target.value })}>
                  <option value="">Select environment</option>
                  {environments.map(env => <option key={env.id} value={env.id}>{env.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.auto_deploy} onChange={e => setForm({ ...form, auto_deploy: e.target.checked })} />
                  <span>Auto Deploy</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showTriggerModal && triggeringPipeline && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Trigger Pipeline: {triggeringPipeline.name}</h2>
              <button className="btn-icon" onClick={() => setShowTriggerModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Branch</label>
                <input className="form-input" value={triggerForm.branch} placeholder={triggeringPipeline.branch} onChange={e => setTriggerForm({ ...triggerForm, branch: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Parameters (JSON)</label>
                <textarea className="form-textarea" value={triggerForm.parameters} onChange={e => setTriggerForm({ ...triggerForm, parameters: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriggerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTrigger} disabled={saving}>{saving ? 'Triggering...' : 'Trigger Build'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}