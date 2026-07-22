import { useState, useEffect } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [createForm, setCreateForm] = useState<CategoryCreateRequest>({
    name: '',
    color: '#3b82f6',
    icon: ''
  });
  const [editForm, setEditForm] = useState<CategoryUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await get_categories();
      setCategories(data.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCategory = await create_category(createForm);
      setCategories(prev => [...prev, newCategory]);
      setShowCreateModal(false);
      setCreateForm({ name: '', color: '#3b82f6', icon: '' });
      setToast('Category created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    
    try {
      const updatedCategory = await update_category(editingCategory.id, editForm);
      setCategories(prev => prev.map(cat => cat.id === updatedCategory.id ? updatedCategory : cat));
      setShowEditModal(false);
      setEditingCategory(null);
      setEditForm({});
      setToast('Category updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    
    try {
      await delete_category(id);
      setCategories(prev => prev.filter(cat => cat.id !== id));
      setToast('Category deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setEditForm({
      name: category.name,
      color: category.color,
      icon: category.icon
    });
    setShowEditModal(true);
  };

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="color-circle" style={{ backgroundColor: String(value) }}></div>
          <code style={{ fontSize: '0.75rem' }}>{String(value)}</code>
        </div>
      )
    },
    {
      key: 'icon',
      header: 'Icon'
    },
    {
      key: 'is_default',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${value ? 'badge-default' : 'badge-custom'}`}>
          {value ? 'Default' : 'Custom'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {!row.is_default && (
            <>
              <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
                ✏️
              </button>
              <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
                🗑️
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Category
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="card">
          <div className="form-error">Error: {error}</div>
        </div>
      ) : (
        <DataTable data={categories} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Category</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  maxLength={50}
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color *</label>
                <input
                  type="color"
                  className="form-input"
                  value={createForm.color}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, color: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Icon *</label>
                <input
                  type="text"
                  maxLength={50}
                  placeholder="e.g. food, car, home"
                  className="form-input"
                  value={createForm.icon}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, icon: e.target.value }))}
                  required
                />
              </div>
              <div className="form-actions">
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

      {showEditModal && editingCategory && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Category</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  maxLength={50}
                  className="form-input"
                  value={editForm.name !== undefined ? editForm.name : editingCategory.name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={editForm.color || editingCategory.color}
                  onChange={(e) => setEditForm(prev => ({ ...prev, color: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Icon</label>
                <input
                  type="text"
                  maxLength={50}
                  className="form-input"
                  value={editForm.icon !== undefined ? editForm.icon : editingCategory.icon}
                  onChange={(e) => setEditForm(prev => ({ ...prev, icon: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}