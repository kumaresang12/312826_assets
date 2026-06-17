import { useEffect, useState } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreate, CategoryUpdate } from '../types';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreate>({ name: '', color: '#6B7280' });
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_categories();
        setCategories(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const openCreateModal = () => {
    setEditingCategory(null);
    setForm({ name: '', color: '#6B7280' });
    setShowModal(true);
  };
  const openEditModal = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({ name: category.name, color: category.color });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        const updateData: CategoryUpdate = { name: form.name, color: form.color };
        const updated = await update_category(editingCategory.id, updateData);
        setCategories(prev => prev.map(c => c.id === updated.id ? updated : c));
        showToast('Category updated');
      } else {
        const created = await create_category(form);
        setCategories(prev => [...prev, created]);
        showToast('Category created');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Tasks in this category will become uncategorized. Continue?')) return;
    try {
      await delete_category(id);
      setCategories(prev => prev.filter(c => c.id !== id));
      showToast('Category deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading categories...</p>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Category</button>
      </div>
      {error && <div className="empty-state"><p>Error: {error}</p></div>}
      {!error && categories.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🏷️</div>
          <div className="empty-title">No categories yet</div>
          <p>Create categories to organize your tasks.</p>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>Color</th>
                <th>Name</th>
                <th>Tasks</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(cat => (
                <tr key={cat.id}>
                  <td>
                    <span className="color-swatch" style={{ backgroundColor: cat.color }}></span>
                  </td>
                  <td style={{ fontWeight: 500 }}>{cat.name}</td>
                  <td>{cat.task_count}</td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn-icon" onClick={() => openEditModal(cat)} title="Edit">
                        ✏️
                      </button>
                      <button className="btn-icon danger" onClick={() => handleDelete(cat.id)} title="Delete">
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCategory ? 'Edit Category' : 'New Category'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  maxLength={50}
                  required
                  placeholder="Category name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="color-input"
                  value={form.color || '#6B7280'}
                  onChange={e => setForm(prev => ({ ...prev, color: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCategory ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}