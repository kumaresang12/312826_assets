import { useState, useEffect } from 'react'
import { get_categories, create_category, update_category, delete_category } from '../api-client'
import type { CategoryResponse, CategoryRequest, CategoryListParams, CategoryType } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [filters, setFilters] = useState<CategoryListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryRequest>({
    name: '',
    type: 'expense',
    color: '#ef4444'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: CategoryListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_categories(params);
      setCategories(response.categories);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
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
      [key]: value === '' ? undefined : value as CategoryType
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await update_category(editingCategory.id, form);
        setToast('Category updated successfully');
      } else {
        await create_category(form);
        setToast('Category created successfully');
      }
      setShowModal(false);
      setEditingCategory(null);
      setForm({
        name: '',
        type: 'expense',
        color: '#ef4444'
      });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      type: category.type,
      color: category.color
    });
    setShowModal(true);
  };

  const handleDelete = async (category: CategoryResponse) => {
    if (window.confirm(`Are you sure you want to delete "${category.name}"?`)) {
      try {
        await delete_category(category.id);
        setToast('Category deleted successfully');
        loadData(filters);
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm({
      name: '',
      type: 'expense',
      color: '#ef4444'
    });
    setShowModal(true);
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${value === 'income' ? 'badge-success' : 'badge-danger'}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span 
            className="color-pill" 
            style={{ backgroundColor: String(value) }}
          ></span>
          <span>{String(value)}</span>
        </div>
      )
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
        <div className="actions">
          <button 
            className="icon-btn"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn"
            onClick={() => handleDelete(row)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <p className="page-description">Manage income and expense categories</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Categories</h2>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Category
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Type</label>
            <select
              className="form-select"
              value={filters.type || ''}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
        </div>

        <DataTable data={categories} columns={columns} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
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
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as CategoryType }))}
                    required
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color *</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="color"
                      className="form-input"
                      value={form.color}
                      onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                      required
                      style={{ width: '60px', padding: '0.25rem' }}
                    />
                    <input
                      type="text"
                      className="form-input"
                      value={form.color}
                      onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                      pattern="^#[0-9A-Fa-f]{6}$"
                      placeholder="#000000"
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCategory ? 'Update Category' : 'Create Category'}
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