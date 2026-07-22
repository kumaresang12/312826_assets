import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { CategoryResponse, CategoryCreate, CategoryUpdate } from '../types';
import { get_categories, create_category, update_category, delete_category } from '../api-client';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreate>({
    name: '',
    color: '#3B82F6',
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await get_categories();
      setCategories(response);
    } catch (err) {
      setToast((err as Error).message);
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
      setShowModal(false);
      setForm({ name: '', color: '#3B82F6' });
      loadCategories();
      setToast('Category created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    
    try {
      const updateData: CategoryUpdate = { ...form };
      await update_category(editingCategory.id, updateData);
      setEditingCategory(null);
      setShowModal(false);
      loadCategories();
      setToast('Category updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      color: category.color,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await delete_category(id);
        loadCategories();
        setToast('Category deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'color',
      header: 'Color',
      render: (color) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '20px',
              height: '20px',
              backgroundColor: String(color),
              borderRadius: '4px',
              border: '1px solid var(--border)',
            }}
          />
          <span>{String(color)}</span>
        </div>
      ),
    },
    {
      key: 'is_default',
      header: 'Type',
      render: (isDefault) => (
        <span className={`badge ${isDefault ? 'badge-success' : 'badge-warning'}`}>
          {isDefault ? 'Default' : 'Custom'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date) => new Date(String(date)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, category) => (
        <div className="actions">
          <button
            onClick={() => handleEdit(category)}
            className="btn btn-outline"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
          {!category.is_default && (
            <button
              onClick={() => handleDelete(category.id)}
              className="btn btn-danger"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <p className="page-subtitle">Manage expense categories</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary"
        >
          Add Category
        </button>
      </div>

      <DataTable
        data={categories}
        columns={columns}
        loading={loading}
        emptyMessage="No categories found. Add your first category to get started!"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingCategory(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editingCategory ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input
                      type="color"
                      className="form-input"
                      value={form.color || '#3B82F6'}
                      onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCategory(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button
            style={{ float: 'right', background: 'none', border: 'none' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}