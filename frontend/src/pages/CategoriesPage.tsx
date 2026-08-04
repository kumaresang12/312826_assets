import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { CategoryResponse, CategoryRequest, CategoryListParams } from '../types';
import { get_categories, create_category, update_category, delete_category } from '../api-client';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CategoryListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [createForm, setCreateForm] = useState<CategoryRequest>({
    name: '',
    description: null,
    color: '#3B82F6',
  });
  const [editForm, setEditForm] = useState<CategoryRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadCategories = async (params: CategoryListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_categories(params);
      setCategories(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof CategoryListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCategory = await create_category(createForm);
      setCategories(prev => [newCategory, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: null,
        color: '#3B82F6',
      });
      setToast('Category created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editForm) return;
    try {
      const updatedCategory = await update_category(editingCategory.id, editForm);
      setCategories(prev => prev.map(cat => cat.id === updatedCategory.id ? updatedCategory : cat));
      setShowEditModal(false);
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

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setEditForm({
      name: category.name,
      description: category.description,
      color: category.color,
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <span className="color-swatch" style={{ backgroundColor: String(value) }} />
      ),
    },
    {
      key: 'name',
      header: 'Name',
      render: (value) => <span>{String(value)}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (value) => <span>{String(value || '')}</span>,
    },
    {
      key: 'task_count',
      header: 'Task Count',
      render: (value) => <span>{String(value)}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value)),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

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

      <div className="filters">
        <input
          type="text"
          placeholder="Search categories..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
      </div>

      {error && <div className="error">{error}</div>}

      {categories.length === 0 ? (
        <div className="table-container">
          <div className="empty-state">
            <div className="empty-state-title">No categories yet</div>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              Create your first category
            </button>
          </div>
        </div>
      ) : (
        <DataTable data={categories} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Category</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form className="modal-body" onSubmit={handleCreateSubmit}>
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
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={createForm.color}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, color: e.target.value }))}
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

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Category</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form className="modal-body" onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, description: e.target.value || null }) : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={editForm.color}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, color: e.target.value }) : null)}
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