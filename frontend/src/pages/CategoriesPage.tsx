import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_categories, create_category, update_category } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CategoryResponse, CategoryCreateRequest, CategoryListParams } from '../types';
export default function CategoriesPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CategoryListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreateRequest>({ name: '', description: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadCategories = async (params: CategoryListParams) => {
    setLoading(true);
    try {
      const res = await get_categories({ ...params, page, page_size: 20 });
      setCategories(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  useEffect(() => { loadCategories(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: (v) => v || '—' },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'expense_count', header: 'Expenses' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <label className="toggle" onClick={(e) => e.stopPropagation()}>
          <input type="checkbox" checked={row.is_active} onChange={() => toggleActive(row)} />
          <span className="toggle-slider"></span>
        </label>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/categories/${row.id}`); }}>📊</button>
      </div>
    )}
  ];
  const openCreate = () => {
    setEditingCategory(null);
    setForm({ name: '', description: '', is_active: true });
    setShowModal(true);
  };
  const openEdit = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({ name: category.name, description: category.description, is_active: category.is_active });
    setShowModal(true);
  };
  const toggleActive = async (category: CategoryResponse) => {
    try {
      await update_category(category.id, { is_active: !category.is_active });
      setToast({ type: 'success', message: `Category ${!category.is_active ? 'activated' : 'deactivated'}` });
      loadCategories(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCategory) {
        await update_category(editingCategory.id, form);
        setToast({ type: 'success', message: 'Category updated' });
      } else {
        await create_category(form);
        setToast({ type: 'success', message: 'Category created' });
      }
      setShowModal(false);
      loadCategories(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSaving(false);
  };
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Category</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <select className="form-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}>
              <option value="">All Status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="filter-item">
            <input type="text" className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
          </div>
        </div>
        <DataTable data={categories} columns={columns} loading={loading} emptyMessage="No categories found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {categories.length} of {total} categories</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCategory ? 'Edit Category' : 'Create Category'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}