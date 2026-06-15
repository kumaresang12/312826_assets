import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_pipelines, create_pipeline, get_pipeline, update_pipeline, delete_pipeline, list_agents, list_pipeline_executions } from '../api-client';
import type { PipelineResponse, PipelineCreateRequest, PipelineListParams, AgentResponse, PipelineExecutionResponse, PipelineStep } from '../types';
import { DOCUMENT_TYPE_OPTIONS, ON_FAILURE_OPTIONS } from '../types';
export default function PipelinesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [executions, setExecutions] = useState<PipelineExecutionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPipeline, setEditingPipeline] = useState<PipelineResponse | null>(null);
  const [detailPipeline, setDetailPipeline] = useState<PipelineResponse | null>(null);
  const [filters, setFilters] = useState<PipelineListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [form, setForm] = useState<PipelineCreateRequest>({
    name: '',
    description: null,
    document_type: 'other',
    steps: [{ step_order: 1, agent_id: '', on_failure: 'stop' }],
    is_active: true,
    config: null,
  });
  const loadPipelines = async () => {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([list_pipelines(filters), list_agents({ page_size: 100 })]);
      setPipelines(pRes.items);
      setMeta(pRes.meta);
      setAgents(aRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (pipelineId: string) => {
    try {
      const [pipeline, execs] = await Promise.all([
        get_pipeline(pipelineId),
        list_pipeline_executions({ pipeline_id: pipelineId, page_size: 10 }),
      ]);
      setDetailPipeline(pipeline);
      setExecutions(execs.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailPipeline(null);
      loadPipelines();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditingPipeline(null);
    setForm({ name: '', description: null, document_type: 'other', steps: [{ step_order: 1, agent_id: '', on_failure: 'stop' }], is_active: true, config: null });
    setShowModal(true);
  };
  const openEdit = (pipeline: PipelineResponse) => {
    setEditingPipeline(pipeline);
    setForm({
      name: pipeline.name,
      description: pipeline.description,
      document_type: pipeline.document_type,
      steps: pipeline.steps.length ? pipeline.steps : [{ step_order: 1, agent_id: '', on_failure: 'stop' }],
      is_active: pipeline.is_active,
      config: pipeline.config,
    });
    setShowModal(true);
  };
  const handleCreate = async () => {
    try {
      const pipeline = await create_pipeline(form);
      setPipelines([pipeline, ...pipelines]);
      setShowModal(false);
      showToast('Pipeline created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingPipeline) return;
    try {
      const updated = await update_pipeline(editingPipeline.id, form);
      setPipelines(pipelines.map((p) => (p.id === updated.id ? updated : p)));
      if (detailPipeline?.id === updated.id) setDetailPipeline(updated);
      setShowModal(false);
      showToast('Pipeline updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (pipelineId: string) => {
    if (!window.confirm('Delete this pipeline?')) return;
    try {
      await delete_pipeline(pipelineId);
      setPipelines(pipelines.filter((p) => p.id !== pipelineId));
      if (detailPipeline?.id === pipelineId) navigate('/pipelines');
      showToast('Pipeline deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (pipeline: PipelineResponse) => {
    try {
      const updated = await update_pipeline(pipeline.id, { is_active: !pipeline.is_active });
      setPipelines(pipelines.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Pipeline ${updated.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const addStep = () => {
    setForm({
      ...form,
      steps: [...form.steps, { step_order: form.steps.length + 1, agent_id: '', on_failure: 'stop' }],
    });
  };
  const removeStep = (idx: number) => {
    const newSteps = form.steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step_order: i + 1 }));
    setForm({ ...form, steps: newSteps });
  };
  const updateStep = (idx: number, field: keyof PipelineStep, value: string) => {
    const newSteps = form.steps.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
    setForm({ ...form, steps: newSteps });
  };
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'document_type', header: 'Doc Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'steps', header: 'Steps', render: (v) => (v as PipelineStep[]).length },
    {
      key: 'is_active',
      header: 'Active',
      render: (v, row) => (
        <button className={`btn btn-sm ${v ? 'btn-success' : 'btn-secondary'}`} onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }}>
          {v ? 'Active' : 'Inactive'}
        </button>
      ),
    },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (detailPipeline) {
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/pipelines')}>← Back to Pipelines</button>
        <div className="page-header">
          <div><h1 className="page-title">{detailPipeline.name}</h1><p className="page-subtitle">Pipeline Configuration</p></div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => openEdit(detailPipeline)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailPipeline.id)}>🗑️ Delete</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Information</h3></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Document Type</span><span className="detail-value"><span className={`pill pill-${detailPipeline.document_type}`}>{detailPipeline.document_type}</span></span></div>
              <div className="detail-row"><span className="detail-label">Active</span><span className="detail-value">{detailPipeline.is_active ? 'Yes' : 'No'}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{detailPipeline.description || '—'}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Steps ({detailPipeline.steps.length})</h3></div>
            <div className="card-body">
              <div className="step-list">
                {detailPipeline.steps.map((step) => {
                  const agent = agents.find((a) => a.id === step.agent_id);
                  return (
                    <div key={step.step_order} className="step-item">
                      <div className="step-number">{step.step_order}</div>
                      <div className="step-content">
                        <div className="step-title">{agent?.name || step.agent_id}</div>
                        <div className="step-meta">On Failure: {step.on_failure}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        {executions.length > 0 && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header"><h3 className="card-title">Recent Executions</h3></div>
            <div className="card-body">
              <DataTable
                data={executions}
                columns={[
                  { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
                  { key: 'current_step', header: 'Progress', render: (v, row) => `${v ?? 0}/${row.total_steps}` },
                  { key: 'duration_ms', header: 'Duration', render: (v) => v ? `${v}ms` : '—' },
                  { key: 'started_at', header: 'Started', render: (v) => v ? new Date(v as string).toLocaleString() : '—' },
                ]}
                onRowClick={(row) => navigate(`/executions/${row.id}`)}
              />
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label required">Document Type</label><select className="select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as typeof form.document_type })}>{DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Steps</label>
                  <div className="steps-builder">
                    {form.steps.map((step, idx) => (
                      <div key={idx} className="step-builder-item">
                        <div className="step-builder-header"><span>Step {step.step_order}</span>{form.steps.length > 1 && <button className="btn btn-sm btn-danger" onClick={() => removeStep(idx)}>Remove</button>}</div>
                        <div className="step-builder-fields">
                          <div className="form-group"><label className="form-label">Agent</label><select className="select" value={step.agent_id} onChange={(e) => updateStep(idx, 'agent_id', e.target.value)}><option value="">Select Agent</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                          <div className="form-group"><label className="form-label">On Failure</label><select className="select" value={step.on_failure} onChange={(e) => updateStep(idx, 'on_failure', e.target.value)}>{ON_FAILURE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
                        </div>
                      </div>
                    ))}
                    <button className="btn btn-secondary" onClick={addStep}>+ Add Step</button>
                  </div>
                </div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Pipelines</h1><p className="page-subtitle">Configure document processing pipelines</p></div><button className="btn btn-primary" onClick={openCreate}>+ Create Pipeline</button></div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input className="input search-input" placeholder="Search pipelines..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
            <select className="select filter-select" value={filters.document_type || ''} onChange={(e) => setFilters({ ...filters, document_type: e.target.value as PipelineListParams['document_type'] || undefined, page: 1 })}><option value="">All Types</option>{DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <select className="select filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All Status</option><option value="true">Active</option><option value="false">Inactive</option></select>
          </div>
          <DataTable data={pipelines} columns={columns} loading={loading} onRowClick={(row) => navigate(`/pipelines/${row.id}`)} />
          {meta.total_pages > 1 && (<div className="pagination"><span className="pagination-info">Page {meta.page} of {meta.total_pages}</span><div className="pagination-controls"><button className="btn btn-sm btn-secondary" disabled={meta.page === 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button><button className="btn btn-sm btn-secondary" disabled={meta.page === meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button></div></div>)}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingPipeline ? 'Edit Pipeline' : 'Create Pipeline'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as typeof form.document_type })}>{DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Steps</label>
                <div className="steps-builder">
                  {form.steps.map((step, idx) => (
                    <div key={idx} className="step-builder-item">
                      <div className="step-builder-header"><span>Step {step.step_order}</span>{form.steps.length > 1 && <button className="btn btn-sm btn-danger" onClick={() => removeStep(idx)}>Remove</button>}</div>
                      <div className="step-builder-fields">
                        <div className="form-group"><label className="form-label">Agent</label><select className="select" value={step.agent_id} onChange={(e) => updateStep(idx, 'agent_id', e.target.value)}><option value="">Select Agent</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                        <div className="form-group"><label className="form-label">On Failure</label><select className="select" value={step.on_failure} onChange={(e) => updateStep(idx, 'on_failure', e.target.value)}>{ON_FAILURE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
                      </div>
                    </div>
                  ))}
                  <button className="btn btn-secondary" onClick={addStep}>+ Add Step</button>
                </div>
              </div>
              <div className="form-group"><label className="checkbox-label"><input type="checkbox" className="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editingPipeline ? handleUpdate : handleCreate}>{editingPipeline ? 'Save' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}