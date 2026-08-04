import { useEffect, useState } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateCategoryRequest>({ name: '', description: '', is_active: true });
  const [editForm, setEditForm] = useState<UpdateCategoryRequest | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCategory = await create_category(createForm);
      setCategories(prev => [...prev, newCategory]);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', is_active: true });
      setToast('Category created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editForm) return;
    try {
      const updated = await update_category(editingCategory.id, editForm);
      setCategories(prev => prev.map(cat => cat.id === updated.id ? updated : cat));
      setEditingCategory(null);
      setEditForm(null);
      setToast('Category updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await delete_category(id);
      setCategories(prev => prev.filter(cat => cat.id !== id));
      setToast('Category deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name',
    },
    {
      key: 'description',
      header: 'Description',
    },
    {
      key: 'request_count',
      header: 'Request Count',
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (value) => value ? 'Yes' : 'No'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button 
            className="icon-btn edit"
            onClick={() => {
              setEditingCategory(row);
              setEditForm({
                name: row.name,
                description: row.description,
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

  if (loading) return <div className="loading">Loading categories...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Category
        </button>
      </div>

      {error && <div className="toast error">{error}</div>}
      {toast && <div className="toast">{toast}</div>}

      <div className="card">
        <DataTable data={categories} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Category</h3>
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
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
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
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingCategory && editForm && (
        <div className="modal-overlay" onClick={() => setEditingCategory(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Category</h3>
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
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev!, description: e.target.value }))}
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
                <button type="button" className="btn btn-secondary" onClick={() => setEditingCategory(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}