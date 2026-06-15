import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_workflow, update_workflow, delete_workflow, execute_workflow, list_workflow_executions, list_documents } from '../api-client';
import type { WorkflowResponse, WorkflowUpdateRequest, WorkflowExecutionResponse, WorkflowExecuteRequest, DocumentResponse } from '../types';
import { WORKFLOW_STATUS_OPTIONS, TRIGGER_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState<WorkflowResponse | null>(null);
  const [executions, setExecutions] = useState<WorkflowExecutionResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showExecute, setShowExecute] = useState(false);
  const [editForm, setEditForm] = useState<WorkflowUpdateRequest>({});
  const [execForm, setExecForm] = useState<WorkflowExecuteRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [w, e] = await Promise.all([get_workflow(id), list_workflow_executions({ workflow_id: id })]);
      setWorkflow(w);
      setExecutions(e.items);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { list_documents({ page_size: 100 }).then(r => setDocuments(r.items)).catch(() => {}); }, []);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_workflow(id, editForm);
      setWorkflow(updated);
      showToast('success', 'Workflow updated');
      setShowEdit(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this workflow?')) return;
    try {
      await delete_workflow(id);
      navigate('/workflows');
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const handleExecute = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await execute_workflow(id, execForm);
      showToast('success', 'Execution started');
      setShowExecute(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<WorkflowExecutionResponse>[] = [
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'current_step', header: 'Progress', render: (v, row) => `${v}/${row.total_steps}` },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'error_message', header: 'Error', render: v => v ? String(v).slice(0, 50) : '—' }
  ];
  if (loading) return <div className="card"><div className="skeleton" style={{ height: 400 }} /></div>;
  if (!workflow) return <div className="card"><div className="empty-state"><div className="empty-state-title">Workflow not found</div></div></div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/workflows')}>← Back to Workflows</a>
      <div className="page-header">
        <div><h1 className="page-title">{workflow.name}</h1><p className="page-subtitle">{workflow.trigger_type} trigger • {workflow.status}</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {workflow.status === 'active' && <button className="btn btn-primary" onClick={() => { setExecForm({}); setShowExecute(true); }}>▶ Execute</button>}
          <button className="btn btn-secondary" onClick={() => { setEditForm({ name: workflow.name, description: workflow.description, trigger_type: workflow.trigger_type, trigger_config: workflow.trigger_config, steps: workflow.steps, status: workflow.status }); setShowEdit(true); }}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <div className="detail-card-title">Workflow Info</div>
          <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value">{workflow.id}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${workflow.status}`}>{workflow.status}</span></span></div>
          <div className="detail-row"><span className="detail-label">Trigger</span><span className="detail-value"><span className="pill pill-info">{workflow.trigger_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Runs</span><span className="detail-value">{workflow.run_count}</span></div>
          <div className="detail-row"><span className="detail-label">Last Run</span><span className="detail-value">{workflow.last_run_at ? new Date(workflow.last_run_at).toLocaleString() : '—'}</span></div>
        </div>
        <div className="detail-card">
          <div className="detail-card-title">Details</div>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{workflow.description || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Steps</span><span className="detail-value">{workflow.steps.length} steps</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(workflow.created_at).toLocaleString()}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="detail-card-title">Steps Configuration</div>
        <div className="json-display">{JSON.stringify(workflow.steps, null, 2)}</div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header"><h3 className="card-title">Executions ({executions.length})</h3></div>
        <DataTable data={executions} columns={columns} emptyMessage="No executions yet." />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Workflow</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Trigger Type</label><select className="form-select" value={editForm.trigger_type || ''} onChange={e => setEditForm(f => ({ ...f, trigger_type: e.target.value as typeof editForm.trigger_type }))}>{TRIGGER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Trigger Config</label><textarea className="form-textarea monospace" value={JSON.stringify(editForm.trigger_config || {}, null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, trigger_config: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Steps</label><textarea className="form-textarea monospace" style={{ minHeight: 150 }} value={JSON.stringify(editForm.steps || [], null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, steps: JSON.parse(e.target.value) })); } catch {} }} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>{WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showExecute && (
        <div className="modal-overlay" onClick={() => setShowExecute(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Execute Workflow</h3><button className="modal-close" onClick={() => setShowExecute(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Documents</label><select className="form-select" multiple value={execForm.document_ids || []} onChange={e => setExecForm(f => ({ ...f, document_ids: Array.from(e.target.selectedOptions, o => o.value) }))} style={{ height: 120 }}>{documents.map(d => <option key={d.id} value={d.id}>{d.filename}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Parameters</label><textarea className="form-textarea monospace" value={JSON.stringify(execForm.parameters || {}, null, 2)} onChange={e => { try { setExecForm(f => ({ ...f, parameters: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowExecute(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExecute} disabled={submitting}>{submitting ? 'Starting...' : 'Execute'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}