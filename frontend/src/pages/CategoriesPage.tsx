import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryRequest } from '../types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryRequest>({ name: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCategory) {
        const updated = await update_category(editingCategory.id, form);
        setCategories(categories.map(c => c.id === updated.id ? updated : c));
        setToast('Category updated successfully');
      } else {
        const newCategory = await create_category(form);
        setCategories([newCategory, ...categories]);
        setToast('Category created successfully');
      }
      setShowModal(false);
      setEditingCategory(null);
      setForm({ name: '' });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      color: category.color
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await delete_category(id);
      setCategories(categories.filter(c => c.id !== id));
      setToast('Category deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => String(value)
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <div
          className="color-preview"
          style={{ backgroundColor: String(value) || '#6b7280' }}
        />
      )
    },
    {
      key: 'task_count',
      header: 'Tasks',
      render: (value) => String(value) + ' task' + (Number(value) !== 1 ? 's' : '')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="btn btn-danger btn-icon"
            onClick={() => handleDelete(row.id)}
            title="Delete"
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
        <h1 className="page-title">Categories</h1>
        <p className="page-subtitle">Organize your tasks with categories</p>
      </div>

      <div className="page-actions">
        <div></div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingCategory(null);
            setForm({ name: '' });
            setShowModal(true);
          }}
        >
          Add Category
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        <DataTable
          data={categories}
          columns={columns}
          loading={loading}
          emptyMessage="No categories found. Create your first category to get started!"
        />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h2>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={form.color || '#3b82f6'}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}