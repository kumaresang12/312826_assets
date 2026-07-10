import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreate, CategoryUpdate } from '../types';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CategoryCreate>({ name: '', color: '#6B7280' });
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const loadCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCategories();
  }, []);
  const handleCreate = () => {
    setEditingId(null);
    setForm({ name: '', color: '#6B7280' });
    setShowModal(true);
  };
  const handleEdit = (cat: CategoryResponse) => {
    setEditingId(cat.id);
    setForm({ name: cat.name, color: cat.color });
    setShowModal(true);
  };
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        const updated = await update_category(editingId, form as CategoryUpdate);
        setCategories(prev => prev.map(c => c.id === editingId ? updated : c));
        showToast('Category updated');
      } else {
        await create_category(form);
        showToast('Category created');
        loadCategories();
      }
      setShowModal(false);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await delete_category(id);
      setCategories(prev => prev.filter(c => c.id !== id));
      showToast('Category deleted');
    } catch (err) {
      showToast((err as Error).message);
    }
  };
  const columns: Column<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, row) => (
        <span className="category-chip" style={{ background: row.color + '20', color: row.color }}>
          <span className="category-dot" style={{ background: row.color }} />
          {row.name}
        </span>
      ),
    },
    {
      key: 'color',
      header: 'Color',
      render: (v) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '20px', height: '20px', borderRadius: '4px', background: v as string }} />
          {v as string}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(v as string).toLocaleDateString(),
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button
          className="btn-icon"
          onClick={e => { e.stopPropagation(); handleDelete(row.id); }}
          title="Delete"
        >
          🗑️
        </button>
      ),
      sortable: false,
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={handleCreate}>Add Category</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-title">Error</div>
            <div className="empty-state-desc">{error}</div>
            <button className="btn btn-primary" onClick={loadCategories}>Retry</button>
          </div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏷️</div>
            <div className="empty-state-title">No categories yet</div>
            <div className="empty-state-desc">Create your first category to organize work items</div>
            <button className="btn btn-primary" onClick={handleCreate}>Create your first category</button>
          </div>
        ) : (
          <DataTable
            data={categories}
            columns={columns}
            keyField="id"
            onRowClick={handleEdit}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingId ? 'Edit Category' : 'Create Category'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    maxLength={50}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div className="color-picker-wrapper">
                    <input
                      type="color"
                      className="color-picker"
                      value={form.color}
                      onChange={e => setForm({ ...form, color: e.target.value })}
                    />
                    <input
                      type="text"
                      className="input"
                      value={form.color}
                      onChange={e => setForm({ ...form, color: e.target.value })}
                      pattern="^#[0-9A-Fa-f]{6}$"
                      maxLength={7}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.name.trim()}>
                  {saving ? 'Saving...' : editingId ? 'Save' : 'Create'}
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