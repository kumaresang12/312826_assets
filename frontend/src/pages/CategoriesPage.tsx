import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { CategoryResponse, CategoryRequest } from '../types';
import { get_categories, create_category, update_category, delete_category } from '../api-client';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryRequest>({
    name: '',
    color: '#6B7280',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_categories();
      setCategories(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingCategory(null);
    setForm({
      name: '',
      color: '#6B7280',
    });
    setShowModal(true);
  };

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      color: category.color,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    try {
      setSubmitting(true);
      if (editingCategory) {
        await update_category(editingCategory.id, form);
        setToast('Category updated successfully');
      } else {
        await create_category(form);
        setToast('Category created successfully');
      }

      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (category: CategoryResponse) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;

    try {
      await delete_category(category.id);
      setToast('Category deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'color',
      header: 'Color',
      render: (value, category) => (
        <span
          className="category-badge"
          style={{ backgroundColor: String(value) }}
        >
          {category.name}
        </span>
      ),
    },
    { key: 'task_count', header: 'Task Count' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, category) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(category)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(category)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="loading">Loading categories...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          Add Category
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <DataTable data={categories} columns={columns} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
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
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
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
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}