import { useState, useEffect } from 'react';
import { list_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreateRequest>({ name: '', slug: '', description: '', parent_id: null, image_url: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_categories();
      setCategories(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', slug: '', description: '', parent_id: null, image_url: '' });
    setShowModal(true);
  };

  const openEdit = (cat: CategoryResponse) => {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description || '', parent_id: cat.parent_id, image_url: cat.image_url || '' });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated: CategoryUpdateRequest = { ...form };
        await update_category(editing.id, updated);
        setToast('Category updated');
      } else {
        await create_category(form);
        setToast('Category created');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await delete_category(id);
      setToast('Category deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'slug', header: 'Slug' },
    { key: 'parent_id', header: 'Parent', render: (v) => {
      if (!v) return '-';
      const parent = categories.find(c => c.id === v);
      return parent?.name || String(v);
    }},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><div className="toast toast-error" style={{ position: 'static' }}>{error}</div></div>;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Categories</h2>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Category</button>
        </div>
        <DataTable<CategoryResponse> data={categories} columns={columns} />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Category' : 'Add Category'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Slug *</label>
                  <input type="text" className="form-input" required value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Category</label>
                  <select className="form-select" value={form.parent_id || ''}
                    onChange={(e) => setForm({ ...form, parent_id: e.target.value || null })}>
                    <option value="">None</option>
                    {categories.filter(c => c.id !== editing?.id).map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Image URL</label>
                  <input type="url" className="form-input" value={form.image_url || ''}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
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