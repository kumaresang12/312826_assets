import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_workflows, create_workflow, update_workflow, delete_workflow, execute_workflow, list_documents } from '../api-client';
import type { WorkflowResponse, WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowListParams, WorkflowExecuteRequest, DocumentResponse } from '../types';
import { WORKFLOW_STATUS_OPTIONS, TRIGGER_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkflowsPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<WorkflowListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showExecute, setShowExecute] = useState(false);
  const [selected, setSelected] = useState<WorkflowResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [form, setForm] = useState<WorkflowCreateRequest>({ name: '', trigger_type: 'manual', steps: [], status: 'draft' });
  const [editForm, setEditForm] = useState<WorkflowUpdateRequest>({});
  const [execForm, setExecForm] = useState<WorkflowExecuteRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_workflows(filters);
      setWorkflows(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { list_documents({ page_size: 100 }).then(r => setDocuments(r.items)).catch(() => {}); }, []);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleCreate = async () => {
    if (!form.name) return;
    setSubmitting(true);
    try {
      await create_workflow(form);
      showToast('success', 'Workflow created');
      setShowCreate(false);
      setForm({ name: '', trigger_type: 'manual', steps: [], status: 'draft' });
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await update_workflow(selected.id, editForm);
      showToast('success', 'Workflow updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (wf: WorkflowResponse) => {
    if (!window.confirm(`Delete "${wf.name}"?`)) return;
    try {
      await delete_workflow(wf.id);
      showToast('success', 'Workflow deleted');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const handleExecute = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await execute_workflow(selected.id, execForm);
      showToast('success', 'Workflow execution started');
      setShowExecute(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openEdit = (wf: WorkflowResponse) => {
    setSelected(wf);
    setEditForm({ name: wf.name, description: wf.description, trigger_type: wf.trigger_type, trigger_config: wf.trigger_config, steps: wf.steps, status: wf.status });
    setShowEdit(true);
  };
  const openExecute = (wf: WorkflowResponse) => {
    setSelected(wf);
    setExecForm({});
    setShowExecute(true);
  };
  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'trigger_type', header: 'Trigger', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'run_count', header: 'Runs' },
    { key: 'last_run_at', header: 'Last Run', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/workflows/${row.id}`)} title="View">👁</button>
        {row.status === 'active' && <button className="btn btn-ghost btn-icon" onClick={() => openExecute(row)} title="Execute">▶</button>}
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Workflows</h1><p className="page-subtitle">{total} workflows</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={loadData}>🔄</button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Workflow</button>
        </div>
      </div>
      <div className="filters-bar">
        <input type="text" className="input input-search" placeholder="Search workflows..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
        <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as WorkflowListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.trigger_type || ''} onChange={e => setFilters(f => ({ ...f, trigger_type: e.target.value as WorkflowListParams['trigger_type'] || undefined, page: 1 }))}>
          <option value="">All Triggers</option>
          {TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable data={workflows} columns={columns} loading={loading} emptyMessage="No workflows. Create your first workflow." onRowClick={row => navigate(`/workflows/${row.id}`)} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create Workflow</h3><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Trigger Type<span className="required">*</span></label><select className="form-select" value={form.trigger_type} onChange={e => setForm(f => ({ ...f, trigger_type: e.target.value as typeof form.trigger_type }))}>{TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Trigger Config (JSON)</label><textarea className="form-textarea monospace" value={JSON.stringify(form.trigger_config || {}, null, 2)} onChange={e => { try { setForm(f => ({ ...f, trigger_config: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Steps (JSON)<span className="required">*</span></label><textarea className="form-textarea monospace" value={JSON.stringify(form.steps, null, 2)} onChange={e => { try { setForm(f => ({ ...f, steps: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'draft'} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))}>{WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEdit && selected && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Workflow</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Trigger Type</label><select className="form-select" value={editForm.trigger_type || ''} onChange={e => setEditForm(f => ({ ...f, trigger_type: e.target.value as typeof editForm.trigger_type }))}>{TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Trigger Config</label><textarea className="form-textarea monospace" value={JSON.stringify(editForm.trigger_config || {}, null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, trigger_config: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Steps</label><textarea className="form-textarea monospace" value={JSON.stringify(editForm.steps || [], null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, steps: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>{WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showExecute && selected && (
        <div className="modal-overlay" onClick={() => setShowExecute(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Execute Workflow</h3><button className="modal-close" onClick={() => setShowExecute(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Documents (optional)</label><select className="form-select" multiple value={execForm.document_ids || []} onChange={e => setExecForm(f => ({ ...f, document_ids: Array.from(e.target.selectedOptions, o => o.value) }))} style={{ height: 120 }}>{documents.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters (JSON)</label><textarea className="form-textarea monospace" value={JSON.stringify(execForm.parameters || {}, null, 2)} onChange={e => { try { setExecForm(f => ({ ...f, parameters: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExecute(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExecute} disabled={submitting}>{submitting ? 'Starting...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}