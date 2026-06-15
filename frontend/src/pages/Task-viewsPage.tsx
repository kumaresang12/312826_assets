import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_task_views, create_task_view, update_task_view, delete_task_view } from '../api-client';
import type { TaskViewResponse, TaskViewCreateRequest, TaskViewUpdateRequest, SortOrder } from '../types';
export default function TaskViewsPage() {
  const [views, setViews] = useState<TaskViewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingView, setEditingView] = useState<TaskViewResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskViewCreateRequest>({
    name: '',
    description: '',
    filters: {},
    is_default: false
  });
  const [editForm, setEditForm] = useState<TaskViewUpdateRequest>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadViews = async () => {
    setLoading(true);
    try {
      const result = await list_task_views();
      setViews(result.data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadViews();
  }, []);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_task_view(createForm);
      setCreateModalOpen(false);
      setCreateForm({ name: '', description: '', filters: {}, is_default: false });
      loadViews();
      showToast('View created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingView) return;
    setSubmitting(true);
    try {
      await update_task_view(editingView.id, editForm);
      setEditModalOpen(false);
      setEditingView(null);
      loadViews();
      showToast('View updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this view?')) return;
    try {
      await delete_task_view(id);
      loadViews();
      showToast('View deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSetDefault = async (view: TaskViewResponse) => {
    try {
      await update_task_view(view.id, { is_default: true });
      loadViews();
      showToast('Default view updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (view: TaskViewResponse) => {
    setEditingView(view);
    setEditForm({
      name: view.name,
      description: view.description || '',
      filters: view.filters,
      sort_by: view.sort_by || undefined,
      sort_order: view.sort_order as SortOrder || undefined,
      is_default: view.is_default
    });
    setEditModalOpen(true);
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  const columns: Column<TaskViewResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: (value) => (value as string) || '-' },
    {
      key: 'is_default',
      header: 'Default',
      render: (value, row) => (
        value ? (
          <span className="pill pill-active">Default</span>
        ) : (
          <button
            className="btn btn-ghost btn-sm"
            onClick={e => { e.stopPropagation(); handleSetDefault(row); }}
          >
            Set Default
          </button>
        )
      )
    },
    { key: 'updated_at', header: 'Updated', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      width: '100px',
      render: (_, row) => (
        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Saved Views</h1>
          <p className="page-subtitle">{views.length} saved views</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
          + New View
        </button>
      </div>
      <div className="card">
        <DataTable<TaskViewResponse>
          data={views}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No saved views"
        />
      </div>
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create View</h2>
              <button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Enter view name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Enter view description"
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={createForm.is_default || false}
                    onChange={e => setCreateForm(f => ({ ...f, is_default: e.target.checked }))}
                  />
                  Set as default view
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={!createForm.name || submitting}
              >
                {submitting ? 'Creating...' : 'Create View'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModalOpen && editingView && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit View</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={editForm.is_default || false}
                    onChange={e => setEditForm(f => ({ ...f, is_default: e.target.checked }))}
                  />
                  Set as default view
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}