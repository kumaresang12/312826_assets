import { useState, useEffect } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { CategoryResponse, CreateCategoryRequest, UpdateCategoryRequest } from '../types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [formData, setFormData] = useState<CreateCategoryRequest>({
    name: '',
    color: '#3B82F6',
    description: ''
  });

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await get_categories();
      setCategories(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCategory = await create_category(formData);
      setCategories([newCategory, ...categories]);
      setShowCreateModal(false);
      setFormData({ name: '', color: '#3B82F6', description: '' });
      setToast('Category created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      const updatedCategory = await update_category(editingCategory.id, formData as UpdateCategoryRequest);
      setCategories(categories.map(c => c.id === editingCategory.id ? updatedCategory : c));
      setEditingCategory(null);
      setToast('Category updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await delete_category(id);
      setCategories(categories.filter(c => c.id !== id));
      setToast('Category deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (category: CategoryResponse) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      color: category.color,
      description: category.description || ''
    });
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <div className="color-swatch" style={{ backgroundColor: String(value) }}></div>
      )
    },
    { key: 'task_count', header: 'Tasks' },
    { key: 'description', header: 'Description' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDeleteCategory(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Category
        </button>
      </div>

      {error && (
        <div style={{ color: 'var(--danger)', marginBottom: '16px' }}>
          Error: {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search categories..."
          />
        </div>
        <button className="icon-btn" onClick={loadCategories}>🔄</button>
      </div>

      <div className="card">
        <DataTable
          data={filteredCategories}
          columns={columns}
          emptyMessage="No categories found."
        />
      </div>

      {(showCreateModal || editingCategory) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingCategory(null);
                  setFormData({ name: '', color: '#3B82F6', description: '' });
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={editingCategory ? handleEditCategory : handleCreateCategory}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <button type="submit" className="btn btn-primary">
                  {editingCategory ? 'Update Category' : 'Create Category'}
                </button>
              </form>
            </div>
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