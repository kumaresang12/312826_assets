import { useEffect, useState } from 'react';
import { get_sla_policies, get_categories, create_sla_policy, update_sla_policy, delete_sla_policy } from '../api-client';
import { PRIORITY_OPTIONS } from '../types';
import type { SLAPolicyResponse, CategoryResponse, CreateSLAPolicyRequest, UpdateSLAPolicyRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function SLAPoliciesPage() {
  const [policies, setPolicies] = useState<SLAPolicyResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<SLAPolicyResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateSLAPolicyRequest>({ 
    name: '', 
    category_id: '', 
    priority: 'medium', 
    response_time_hours: 4, 
    resolution_time_hours: 24, 
    is_active: true 
  });
  const [editForm, setEditForm] = useState<UpdateSLAPolicyRequest | null>(null);

  useEffect(() => {
    loadData();
    loadCategories();
  }, []);

  const loadData = async () => {
    try {
      const data = await get_sla_policies();
      setPolicies(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPolicy = await create_sla_policy(createForm);
      setPolicies(prev => [...prev, newPolicy]);
      setShowCreateModal(false);
      setCreateForm({ 
        name: '', 
        category_id: '', 
        priority: 'medium', 
        response_time_hours: 4, 
        resolution_time_hours: 24, 
        is_active: true 
      });
      setToast('SLA Policy created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPolicy || !editForm) return;
    try {
      const updated = await update_sla_policy(editingPolicy.id, editForm);
      setPolicies(prev => prev.map(policy => policy.id === updated.id ? updated : policy));
      setEditingPolicy(null);
      setEditForm(null);
      setToast('SLA Policy updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this SLA policy?')) return;
    try {
      await delete_sla_policy(id);
      setPolicies(prev => prev.filter(policy => policy.id !== id));
      setToast('SLA Policy deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<SLAPolicyResponse>[] = [
    {
      key: 'name',
      header: 'Name',
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (value as any)?.name || ''
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'response_time_hours',
      header: 'Response Time (hours)',
    },
    {
      key: 'resolution_time_hours',
      header: 'Resolution Time (hours)',
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (value) => value ? 'Yes' : 'No'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button 
            className="icon-btn edit"
            onClick={() => {
              setEditingPolicy(row);
              setEditForm({
                name: row.name,
                response_time_hours: row.response_time_hours,
                resolution_time_hours: row.resolution_time_hours,
                is_active: row.is_active
              });
            }}
          >
            ✏️
          </button>
          <button 
            className="icon-btn delete"
            onClick={() => handleDelete(String(value))}
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading SLA policies...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">SLA Policies</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add SLA Policy
        </button>
      </div>

      {error && <div className="toast error">{error}</div>}
      {toast && <div className="toast">{toast}</div>}

      <div className="card">
        <DataTable data={policies} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create SLA Policy</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={createForm.category_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, category_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Response Time (hours) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.response_time_hours}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, response_time_hours: Number(e.target.value) }))}
                    min="1"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Time (hours) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.resolution_time_hours}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, resolution_time_hours: Number(e.target.value) }))}
                    min="1"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={createForm.is_active}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create SLA Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingPolicy && editForm && (
        <div className="modal-overlay" onClick={() => setEditingPolicy(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit SLA Policy</h3>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Response Time (hours)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.response_time_hours || 0}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, response_time_hours: Number(e.target.value) }))}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Time (hours)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.resolution_time_hours || 0}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, resolution_time_hours: Number(e.target.value) }))}
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={editForm.is_active || false}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, is_active: e.target.checked }))}
                    />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingPolicy(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update SLA Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}