import { useState, useEffect, useCallback } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest, CategoryListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CategoryListParams>({ search: '', page: 1, page_size: 20 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<CategoryCreateRequest>({ name: '', color: '#6B7280', description: '' });
  const [editForm, setEditForm] = useState<CategoryUpdateRequest>({});
  const loadCategories = useCallback(async (params: CategoryListParams) => {
    setLoading(true);
    try {
      const res = await get_categories(params);
      setCategories(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadCategories(filters); }, [filters, loadCategories]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const handleCreate = async () => {
    try {
      await create_category(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', color: '#6B7280', description: '' });
      setToast('Category created successfully');
      loadCategories(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEditModal = (category: CategoryResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCategory(category);
    setEditForm({ name: category.name, color: category.color, description: category.description });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!editingCategory) return;
    try {
      await update_category(editingCategory.id, editForm);
      setShowEditModal(false);
      setEditingCategory(null);
      setToast('Category updated successfully');
      loadCategories(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await delete_category(id);
      setToast('Category deleted successfully');
      loadCategories(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<CategoryResponse>[] = [
    { key: 'color', header: 'Color', render: (_, row) => <div className="color-swatch" style={{ background: row.color }} /> },
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'description', header: 'Description', render: (_, row) => <span style={{ color: 'var(--text-secondary)' }}>{row.description || '-'}</span> },
    { key: 'task_count', header: 'Tasks' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
        <button className="btn-icon" onClick={e => openEditModal(row, e)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">{total} categories</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Category</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search categories..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
      </div>
      <DataTable<CategoryResponse> data={categories} columns={columns} keyField="id" loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Page {page} of {totalPages} ({total} items)</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Category</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input type="color" value={createForm.color} onChange={e => setCreateForm(f => ({ ...f, color: e.target.value }))} style={{ width: 50, height: 40, border: 'none', cursor: 'pointer' }} />
                  <input type="text" className="form-input" value={createForm.color} onChange={e => setCreateForm(f => ({ ...f, color: e.target.value }))} style={{ flex: 1 }} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name.trim()}>Create Category</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingCategory && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Category</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input type="color" value={editForm.color || '#6B7280'} onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))} style={{ width: 50, height: 40, border: 'none', cursor: 'pointer' }} />
                  <input type="text" className="form-input" value={editForm.color || ''} onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))} style={{ flex: 1 }} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}