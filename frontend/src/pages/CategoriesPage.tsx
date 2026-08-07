import { useState, useEffect } from 'react';
import { get_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryItem, CategoryCreate, CategoryUpdate } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [form, setForm] = useState<CategoryCreate>({ name: '', slug: '', sub_categories: [], is_active: true });
  const [subInput, setSubInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const loadCategories = async () => {
    try {
      const res = await get_categories();
      setCategories(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadCategories(); }, []);
  const generateSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  const handleCreate = () => {
    setEditing(null);
    setForm({ name: '', slug: '', sub_categories: [], is_active: true });
    setShowModal(true);
  };
  const handleEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setForm({ name: cat.name, slug: cat.slug, sub_categories: cat.sub_categories, is_active: cat.is_active });
    setShowModal(true);
  };
  const handleDelete = async (cat: CategoryItem) => {
    if (!window.confirm(`Delete category ${cat.name}?`)) return;
    try {
      await delete_category(cat.id);
      setToast('Category deleted');
      loadCategories();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const updateData: CategoryUpdate = { name: form.name, sub_categories: form.sub_categories, is_active: form.is_active };
        await update_category(editing.id, updateData);
        setToast('Category updated');
      } else {
        await create_category(form);
        setToast('Category created');
      }
      setShowModal(false);
      loadCategories();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const addSubCategory = () => {
    if (subInput.trim() && !form.sub_categories?.includes(subInput.trim())) {
      setForm({ ...form, sub_categories: [...(form.sub_categories || []), subInput.trim()] });
      setSubInput('');
    }
  };
  const removeSubCategory = (sub: string) => {
    setForm({ ...form, sub_categories: form.sub_categories?.filter(s => s !== sub) });
  };
  const columns: Column<CategoryItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'slug', header: 'Slug' },
    { key: 'sub_categories', header: 'Sub-Categories', render: v => (v as string[]).join(', ') || '-' },
    { key: 'is_active', header: 'Status', render: v => <span className={`badge ${v ? 'badge-green' : 'badge-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'actions', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => handleEdit(row)}><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="icon-btn" onClick={() => handleDelete(row)}><svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Category</button>
      </div>
      <div className="card">
        <DataTable data={categories} columns={columns} loading={loading} />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Category' : 'New Category'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : generateSlug(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Slug</label>
                  <input className="form-input" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} required disabled={!!editing} />
                </div>
                <div className="form-group">
                  <label className="form-label">Sub-Categories</label>
                  <div className="tag-input">
                    {form.sub_categories?.map(sub => (
                      <span key={sub} className="tag">{sub}<button type="button" className="tag-remove" onClick={() => removeSubCategory(sub)}>×</button></span>
                    ))}
                    <input placeholder="Add sub-category..." value={subInput} onChange={e => setSubInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubCategory(); } }} />
                  </div>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}