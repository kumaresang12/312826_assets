import { useState, useEffect } from 'react';
import { list_expense_categories, create_expense_category, update_expense_category, delete_expense_category } from '../api-client';
import type { ExpenseCategoryResponse, ExpenseCategoryListParams, ExpenseCategoryCreate, ExpenseCategoryUpdate } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CategoriesPage() {
  const [categories, setCategories] = useState<ExpenseCategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseCategoryListParams>({});
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ExpenseCategoryResponse | null>(null);
  const [form, setForm] = useState<ExpenseCategoryCreate>({ name: '', code: '', description: '', daily_limit: null, per_item_limit: null, requires_receipt: true, is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await list_expense_categories(filters); setCategories(data.items); setTotal(data.total); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const openCreateModal = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', daily_limit: null, per_item_limit: null, requires_receipt: true, is_active: true });
    setShowModal(true);
  };
  const openEditModal = (cat: ExpenseCategoryResponse) => {
    setEditing(cat);
    setForm({ name: cat.name, code: cat.code, description: cat.description, daily_limit: cat.daily_limit, per_item_limit: cat.per_item_limit, requires_receipt: cat.requires_receipt, is_active: cat.is_active });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.code) { setToast('Please fill required fields'); return; }
    setSubmitting(true);
    try {
      if (editing) {
        const updateData: ExpenseCategoryUpdate = { name: form.name, description: form.description, daily_limit: form.daily_limit, per_item_limit: form.per_item_limit, requires_receipt: form.requires_receipt, is_active: form.is_active };
        await update_expense_category(editing.id, updateData);
        setToast('Category updated');
      } else {
        await create_expense_category(form);
        setToast('Category created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this category?')) return;
    try { await delete_expense_category(id); setToast('Category deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (amount: number | null) => amount !== null ? `$${amount.toFixed(2)}` : '-';
  const handleFilterChange = (value: string) => {
    if (value === 'true') setFilters({ ...filters, is_active: true });
    else if (value === 'false') setFilters({ ...filters, is_active: false });
    else setFilters({ ...filters, is_active: undefined });
  };
  const columns: Column<ExpenseCategoryResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'daily_limit', header: 'Daily Limit', render: v => formatCurrency(v as number | null) },
    { key: 'per_item_limit', header: 'Per Item Limit', render: v => formatCurrency(v as number | null) },
    { key: 'requires_receipt', header: 'Receipt Required', render: v => v ? '✓' : '✗' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn" onClick={(e) => handleDelete(row.id, e)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  if (loading && categories.length === 0) return <div className="loading">Loading categories...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Expense Categories</h1><button className="btn btn-primary" onClick={openCreateModal}>+ New Category</button></div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.is_active === true ? 'true' : filters.is_active === false ? 'false' : ''} onChange={e => handleFilterChange(e.target.value)}>
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
        <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }}>{total} categories</span>
      </div>
      <div className="card">
        {categories.length === 0 ? <div className="empty-state"><p>No categories</p><button className="btn btn-primary" onClick={openCreateModal}>Create First Category</button></div> : <DataTable data={categories} columns={columns} keyField="id" onRowClick={openEditModal} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Category' : 'Create Category'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
                {!editing && <div className="form-group"><label className="form-label required">Code</label><input type="text" className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required /></div>}
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Daily Limit</label><input type="number" step="0.01" min="0" className="form-input" value={form.daily_limit ?? ''} onChange={e => setForm({ ...form, daily_limit: e.target.value ? parseFloat(e.target.value) : null })} /></div>
                <div className="form-group"><label className="form-label">Per Item Limit</label><input type="number" step="0.01" min="0" className="form-input" value={form.per_item_limit ?? ''} onChange={e => setForm({ ...form, per_item_limit: e.target.value ? parseFloat(e.target.value) : null })} /></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.requires_receipt} onChange={e => setForm({ ...form, requires_receipt: e.target.checked })} /><span>Requires Receipt</span></label></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /><span>Active</span></label></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}