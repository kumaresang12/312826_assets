import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_workflows, create_workflow, update_workflow, delete_workflow } from '../api-client';
import type { WorkflowResponse, CreateWorkflowInput, UpdateWorkflowInput } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function WorkflowsPage() {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<WorkflowResponse | null>(null);
  const [form, setForm] = useState<CreateWorkflowInput>({ name: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadWorkflows = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_workflows();
      setWorkflows(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadWorkflows(); }, []);

  const handleCreate = () => {
    setEditingWorkflow(null);
    setForm({ name: '' });
    setShowModal(true);
  };

  const handleEdit = (workflow: WorkflowResponse) => {
    setEditingWorkflow(workflow);
    setForm({ name: workflow.name, description: workflow.description });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this workflow?')) return;
    try {
      await delete_workflow(id);
      setToast('Workflow deleted');
      loadWorkflows();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingWorkflow) {
        const updateData: UpdateWorkflowInput = { name: form.name, description: form.description };
        await update_workflow(editingWorkflow.id, updateData);
        setToast('Workflow updated');
      } else {
        await create_workflow(form);
        setToast('Workflow created');
      }
      setShowModal(false);
      loadWorkflows();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'created_at', header: 'Created' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/workflows/${row.id}`)}>View</button>
        <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];

  if (loading) return <div className="loading">Loading workflows...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Workflows</h1>
        <button className="btn btn-primary" onClick={handleCreate}>Create Workflow</button>
      </div>
      {workflows.length === 0 ? (
        <div className="empty">No workflows found.</div>
      ) : (
        <DataTable<WorkflowResponse> data={workflows} columns={columns} />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingWorkflow ? 'Edit Workflow' : 'Create Workflow'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}