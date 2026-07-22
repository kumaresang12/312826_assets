import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreateRequest>({
    name: '',
    description: '',
    color: '#3b82f6',
    icon: ''
  });

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await get_categories();
      setCategories(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_category(form);
      setToast('Category created successfully');
      setShowModal(false);
      resetForm();
      loadCategories();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    try {
      await update_category(editingCategory.id, form as CategoryUpdateRequest);
      setToast('Category updated successfully');
      setShowModal(false);
      setEditingCategory(null);
      resetForm();
      loadCategories();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await delete_category(id);
      setToast('Category deleted successfully');
      loadCategories();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      color: '#3b82f6',
      icon: ''
    });
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      description: category.description || '',
      color: category.color || '#3b82f6',
      icon: category.icon || ''
    });
    setShowModal(true);
  };

  const getColorBadge = (color: string | null) => {
    return (
      <div
        style={{
          width: '24px',
          height: '24px',
          borderRadius: '50%',
          backgroundColor: color || '#6b7280',
          border: '2px solid var(--border)'
        }}
      />
    );
  };

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => getColorBadge(String(value))
    },
    {
      key: 'description',
      header: 'Description',
      render: (value) => value || 'N/A'
    },
    {
      key: 'icon',
      header: 'Icon',
      render: (value) => value || 'N/A'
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Category
        </button>
      </div>

      <DataTable
        data={categories}
        columns={columns}
        loading={loading}
        emptyMessage="No categories found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={editingCategory ? handleUpdate : handleCreate}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    maxLength={255}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-control"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    style={{ height: '40px' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Icon</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    placeholder="e.g., 🍕, 🚗, 🏠"
                    maxLength={50}
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingCategory ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}