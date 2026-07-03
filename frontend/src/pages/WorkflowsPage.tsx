import { useState, useEffect } from 'react';
import { get_workflows, create_workflow, update_workflow, delete_workflow } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { WorkflowResponse, WorkflowRequest, WorkflowListParams } from '../types';

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<WorkflowResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [filters, setFilters] = useState<WorkflowListParams>({
    department: '',
    role: '',
    active: undefined,
  });

  const [form, setForm] = useState<WorkflowRequest>({
    name: '',
    department: '',
    role: '',
    description: '',
    template_tasks: '{}',
    is_active: true,
    estimated_days: 1,
  });

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const params: WorkflowListParams = {};
      if (filters.department) params.department = filters.department;
      if (filters.role) params.role = filters.role;
      if (filters.active !== undefined) params.active = filters.active;

      const data = await get_workflows(params);
      setWorkflows(data.workflows);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, [filters]);

  const handleFilterChange = (field: keyof WorkflowListParams, value: any) => {
    setFilters({ ...filters, [field]: value });
  };

  const handleCreate = async () => {
    try {
      const newWorkflow = await create_workflow(form);
      setWorkflows([...workflows, newWorkflow]);
      setShowModal(false);
      resetForm();
      setToast('Workflow created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (workflow: WorkflowResponse) => {
    setEditingWorkflow(workflow);
    setForm({
      name: workflow.name,
      department: workflow.department,
      role: workflow.role,
      description: workflow.description,
      template_tasks: workflow.template_tasks,
      is_active: workflow.is_active,
      estimated_days: workflow.estimated_days,
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingWorkflow) return;
    try {
      const updatedWorkflow = await update_workflow(editingWorkflow.id, form);
      setWorkflows(workflows.map(w => w.id === editingWorkflow.id ? updatedWorkflow : w));
      setShowModal(false);
      setEditingWorkflow(null);
      resetForm();
      setToast('Workflow updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this workflow?')) return;
    try {
      await delete_workflow(id);
      setWorkflows(workflows.filter(w => w.id !== id));
      setToast('Workflow deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const toggleActive = async (workflow: WorkflowResponse) => {
    try {
      const updatedWorkflow = await update_workflow(workflow.id, {
        ...workflow,
        is_active: !workflow.is_active,
      });
      setWorkflows(workflows.map(w => w.id === workflow.id ? updatedWorkflow : w));
      setToast(`Workflow ${updatedWorkflow.is_active ? 'activated' : 'deactivated'}`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      department: '',
      role: '',
      description: '',
      template_tasks: '{}',
      is_active: true,
      estimated_days: 1,
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingWorkflow(null);
    resetForm();
  };

  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'role', header: 'Role' },
    { key: 'estimated_days', header: 'Est. Days' },
    { key: 'usage_count', header: 'Usage Count' },
    {
      key: 'is_active',
      header: 'Active',
      render: (value, row) => (
        <button
          onClick={() => toggleActive(row)}
          className={`badge ${value ? 'badge-active' : 'badge-inactive'}`}
          style={{ cursor: 'pointer', border: 'none' }}
        >
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workflow Templates</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={loadWorkflows} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            + Add Workflow
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            >
              <option value="">All Departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Marketing">Marketing</option>
              <option value="Sales">Sales</option>
              <option value="HR">HR</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by role..."
              value={filters.role || ''}
              onChange={(e) => handleFilterChange('role', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="form-checkbox">
              <input
                type="checkbox"
                checked={filters.active === true}
                onChange={(e) => handleFilterChange('active', e.target.checked ? true : undefined)}
              />
              <span>Active only</span>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={workflows}
        columns={columns}
        loading={loading}
        emptyMessage="No workflows found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingWorkflow ? 'Edit Workflow' : 'Add Workflow'}
              </h3>
              <button onClick={closeModal} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.department}
                    onChange={(e) => setForm({...form, department: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.role}
                    onChange={(e) => setForm({...form, role: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Days *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={form.estimated_days}
                    onChange={(e) => setForm({...form, estimated_days: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Template Tasks (JSON)</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    placeholder='{"tasks": []}'
                    value={form.template_tasks}
                    onChange={(e) => setForm({...form, template_tasks: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({...form, is_active: e.target.checked})}
                    />
                    <span>Active</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={closeModal} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={editingWorkflow ? handleUpdate : handleCreate}
                className="btn btn-primary"
              >
                {editingWorkflow ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}