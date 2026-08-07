import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_cost_centers, create_cost_center, update_cost_center, delete_cost_center } from '../api-client';
import type { CostCenterResponse, CostCenterCreate, CostCenterUpdate, CostCenterListParams } from '../types';
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
export default function CostCentersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<CostCenterResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CostCenterListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CostCenterResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<CostCenterCreate>({ code: '', name: '', description: '', budget_amount: 0, budget_owner: '' });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_cost_centers(filters);
        setItems(res.items);
        setTotal(res.total);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => {
    setEditItem(null);
    setForm({ code: '', name: '', description: '', budget_amount: 0, budget_owner: '' });
    setShowModal(true);
  };
  const openEdit = (item: CostCenterResponse) => {
    setEditItem(item);
    setForm({ code: item.code, name: item.name, description: item.description || '', budget_amount: item.budget_amount, budget_owner: item.budget_owner });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: CostCenterUpdate = { name: form.name, description: form.description || undefined, budget_amount: form.budget_amount, budget_owner: form.budget_owner };
        const updated = await update_cost_center(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        showToast('Cost center updated');
      } else {
        const created = await create_cost_center({ ...form, description: form.description || undefined });
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        showToast('Cost center created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (item: CostCenterResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_cost_center(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      showToast('Cost center deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<CostCenterResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'budget_amount', header: 'Budget', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'spent_amount', header: 'Spent', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'available_amount', header: 'Available', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'budget_owner', header: 'Owner' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cost Centers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Cost Center</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state"><p>No cost centers found.</p><button className="btn btn-primary" onClick={openCreate}>Add Cost Center</button></div>
        ) : (
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/cost-centers/${row.id}`)}
            actions={row => (
              <div className="actions">
                <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
        )}
        {total > (filters.page_size || 20) && (
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span style={{ padding: '0.5rem' }}>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Cost Center' : 'New Cost Center'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Code <span className="required">*</span></label><input className="form-input" required disabled={!!editItem} value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Budget Amount <span className="required">*</span></label><input className="form-input" type="number" step="0.01" min={0} required value={form.budget_amount} onChange={e => setForm(f => ({ ...f, budget_amount: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Budget Owner <span className="required">*</span></label><input className="form-input" required value={form.budget_owner} onChange={e => setForm(f => ({ ...f, budget_owner: e.target.value }))} /></div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}