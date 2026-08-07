import { useState, useEffect } from 'react';
import { list_categories, create_category, update_category, delete_category } from '../api-client';
import type { CategoryResponse, CategoryCreate, CategoryUpdate, CategoryListParams } from '../types';
import { PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CategoryListParams>({ level: undefined });
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [form, setForm] = useState<CategoryCreate>({ name: '', description: '', level: 1, parent_id: null, default_priority: undefined });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadCategories = async (params: CategoryListParams) => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: CategoryListParams = { ...params };
      Object.keys(cleanParams).forEach(k => {
        const key = k as keyof CategoryListParams;
        if (cleanParams[key] === undefined) delete cleanParams[key];
      });
      const [filteredData, allData] = await Promise.all([
        list_categories(cleanParams),
        list_categories({}),
      ]);
      setCategories(filteredData.items);
      setTotal(filteredData.total);
      setAllCategories(allData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCategories(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingCategory(null);
    setForm({ name: '', description: '', level: 1, parent_id: null, default_priority: undefined });
    setShowModal(true);
  };
  const openEditModal = (category: CategoryResponse) => {
    setEditingCategory(category);
    setForm({ name: category.name, description: category.description || '', level: category.level, parent_id: category.parent_id, default_priority: category.default_priority || undefined });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingCategory) {
        const updateData: CategoryUpdate = { name: form.name, description: form.description, default_priority: form.default_priority };
        await update_category(editingCategory.id, updateData);
        setToast('Category updated successfully');
      } else {
        await create_category(form);
        setToast('Category created successfully');
      }
      setShowModal(false);
      loadCategories(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (category: CategoryResponse) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await delete_category(category.id);
      setToast('Category deleted successfully');
      loadCategories(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const parentOptions = allCategories.filter(c => c.level === form.level - 1);
  const columns: Column<CategoryResponse>[] = [
    { key: 'name', header: 'Name', render: (v, row) => <span style={{ paddingLeft: (row.level - 1) * 20, fontWeight: 500 }}>{String(v)}</span> },
    { key: 'level', header: 'Level', render: (v) => `L${v}` },
    { key: 'parent_name', header: 'Parent', render: (v) => v ? String(v) : '-' },
    { key: 'default_priority', header: 'Default Priority', render: (v) => v ? <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Categories ({total})</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Category</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.level ?? ''} onChange={(e) => setFilters({ level: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">All Levels</option>
          <option value="1">Level 1</option>
          <option value="2">Level 2</option>
          <option value="3">Level 3</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading categories...</div> : (
        <div className="card">
          <DataTable
            data={categories}
            columns={columns}
            actions={(row) => (
              <div className="actions-row">
                <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>Delete</button>
              </div>
            )}
          />
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCategory ? 'Edit Category' : 'Add Category'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              {!editingCategory && (
                <div className="form-group"><label className="form-label required">Level</label><select className="form-select" value={form.level} onChange={(e) => setForm(f => ({ ...f, level: Number(e.target.value), parent_id: null }))}><option value={1}>Level 1</option><option value={2}>Level 2</option><option value={3}>Level 3</option></select></div>
              )}
              {!editingCategory && form.level > 1 && (
                <div className="form-group"><label className="form-label">Parent Category</label><select className="form-select" value={form.parent_id || ''} onChange={(e) => setForm(f => ({ ...f, parent_id: e.target.value || null }))}><option value="">Select parent...</option>{parentOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label">Default Priority</label><select className="form-select" value={form.default_priority || ''} onChange={(e) => setForm(f => ({ ...f, default_priority: e.target.value as CategoryCreate['default_priority'] || undefined }))}><option value="">None</option>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name}>{saving ? 'Saving...' : editingCategory ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}