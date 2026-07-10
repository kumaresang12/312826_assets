import { useState, useEffect } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreate, CategoryUpdate } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryResponse | null>(null);
  const [formData, setFormData] = useState<CategoryCreate>({ name: '', color: '#6B7280' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadCategories(); }, []);
  const openCreateModal = () => {
    setFormData({ name: '', color: '#6B7280' });
    setFormError(null);
    setSelectedCategory(null);
    setModalMode('create');
  };
  const openEditModal = (category: CategoryResponse) => {
    setFormData({ name: category.name, color: category.color });
    setFormError(null);
    setSelectedCategory(category);
    setModalMode('edit');
  };
  const closeModal = () => {
    setModalMode(null);
    setSelectedCategory(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError('Name is required'); return; }
    setSubmitting(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await create_category(formData);
        showToast('Category created', 'success');
      } else if (modalMode === 'edit' && selectedCategory) {
        const updateData: CategoryUpdate = { name: formData.name, color: formData.color };
        await update_category(selectedCategory.id, updateData);
        showToast('Category updated', 'success');
      }
      closeModal();
      loadCategories();
    } catch (err) { setFormError((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this category? Work items in this category will have their category set to null.')) return;
    try {
      await delete_category(id);
      setCategories(prev => prev.filter(c => c.id !== id));
      showToast('Category deleted', 'success');
    } catch (err) { showToast((err as Error).message, 'error'); }
  };
  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => (
      <span className="category-chip" style={{ background: `${row.color}20` }}>
        <span className="category-dot" style={{ background: row.color }}></span>
        {row.name}
      </span>
    )},
    { key: 'color', header: 'Color', render: (v) => <div className="color-preview" style={{ background: v as string }}></div> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: '', render: (_, row) => (
      <button className="btn btn-icon" onClick={(e) => handleDelete(row.id, e)} title="Delete">🗑️</button>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>Add Category</button>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p><button className="btn btn-primary" onClick={loadCategories}>Retry</button></div>
      ) : categories.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">🏷️</div>
          <div className="empty-title">No categories yet</div>
          <div className="empty-text">Create categories to organize your work items</div>
          <button className="btn btn-primary" onClick={openCreateModal}>Create your first category</button>
        </div>
      ) : (
        <div className="card">
          <DataTable<CategoryResponse> data={categories} columns={columns} onRowClick={openEditModal} keyExtractor={(row) => row.id} />
        </div>
      )}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'create' ? 'Create Category' : 'Edit Category'}</h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <p className="form-error" style={{ marginBottom: 'var(--spacing-md)' }}>{formError}</p>}
                <div className="form-group">
                  <label className="form-label">Name <span className="form-required">*</span></label>
                  <input type="text" className="input" maxLength={50} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                    <input type="color" value={formData.color || '#6B7280'} onChange={(e) => setFormData({ ...formData, color: e.target.value })} style={{ width: '50px', height: '40px', padding: 0, border: 'none', cursor: 'pointer' }} />
                    <input type="text" className="input" value={formData.color || '#6B7280'} onChange={(e) => setFormData({ ...formData, color: e.target.value })} pattern="^#[0-9A-Fa-f]{6}$" maxLength={7} style={{ flex: 1 }} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? (modalMode === 'create' ? 'Creating...' : 'Saving...') : (modalMode === 'create' ? 'Create' : 'Save')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}