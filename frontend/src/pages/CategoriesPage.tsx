import { useState, useEffect } from 'react';
import { list_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreateRequest>({ name: '', display_order: 0 });
  const [saving, setSaving] = useState(false);
  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await list_categories();
      setCategories(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCategories();
  }, []);
  const openCreate = () => {
    setForm({ name: '', display_order: 0 });
    setEditing(null);
    setModal('create');
  };
  const openEdit = (cat: CategoryResponse) => {
    setForm({ name: cat.name, display_order: cat.display_order });
    setEditing(cat);
    setModal('edit');
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (modal === 'create') {
        const created = await create_category(form);
        setCategories(prev => [...prev, created]);
        setToast('Category created');
      } else if (editing) {
        const updateData: CategoryUpdateRequest = { ...form };
        const updated = await update_category(editing.id, updateData);
        setCategories(prev => prev.map(c => c.id === editing.id ? updated : c));
        setToast('Category updated');
      }
      setModal(null);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (cat: CategoryResponse) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await delete_category(cat.id);
      setCategories(prev => prev.filter(c => c.id !== cat.id));
      setToast('Category deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Category</button>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner" /></div> : categories.length === 0 ? (
          <div className="empty-state">No categories found. Add one to get started!</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Display Order</th>
                  <th>Items</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(cat => (
                  <tr key={cat.id}>
                    <td>{cat.name}</td>
                    <td>{cat.display_order}</td>
                    <td>{cat.item_count}</td>
                    <td>{new Date(cat.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="icon-btn" onClick={() => openEdit(cat)} title="Edit">✏️</button>
                        <button className="icon-btn delete" onClick={() => handleDelete(cat)} title="Delete">🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modal === 'create' ? 'Add Category' : 'Edit Category'}</h2>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Display Order</label>
              <input type="number" min="0" className="form-input" value={form.display_order ?? 0} onChange={e => setForm(f => ({ ...f, display_order: parseInt(e.target.value) || 0 }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!form.name || saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}