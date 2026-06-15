import { useState, useEffect } from 'react';
import { list_budget_allocations, list_waves, create_budget_allocation, update_budget_allocation, delete_budget_allocation } from '../api-client';
import type { BudgetAllocationResponse, BudgetAllocationCreateRequest, BudgetAllocationUpdateRequest, WaveResponse, BudgetCategory } from '../types';
import { BUDGET_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function BudgetAllocationsPage() {
  const [allocations, setAllocations] = useState<BudgetAllocationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ wave_id: '', category: '' as BudgetCategory | '' });
  const [showModal, setShowModal] = useState(false);
  const [showSpendModal, setShowSpendModal] = useState(false);
  const [editing, setEditing] = useState<BudgetAllocationResponse | null>(null);
  const [form, setForm] = useState<BudgetAllocationCreateRequest>({ category: 'personnel', description: '', allocated_amount: 0 });
  const [spendAmount, setSpendAmount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [allocData, wavesData] = await Promise.all([
        list_budget_allocations({ wave_id: filters.wave_id || undefined, category: filters.category || undefined }),
        list_waves()
      ]);
      setAllocations(allocData.items || []);
      setWaves(wavesData.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_budget_allocation(form);
      setAllocations([...allocations, created]);
      setShowModal(false);
      setForm({ category: 'personnel', description: '', allocated_amount: 0 });
      setToast('Allocation created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: BudgetAllocationUpdateRequest = { description: form.description, allocated_amount: form.allocated_amount, notes: form.notes };
      const updated = await update_budget_allocation(editing.id, updateData);
      setAllocations(allocations.map(a => a.id === updated.id ? updated : a));
      setEditing(null);
      setShowModal(false);
      setToast('Allocation updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleRecordSpend = async () => {
    if (!editing) return;
    try {
      const updated = await update_budget_allocation(editing.id, { spent_amount: editing.spent_amount + spendAmount });
      setAllocations(allocations.map(a => a.id === updated.id ? updated : a));
      setEditing(null);
      setShowSpendModal(false);
      setSpendAmount(0);
      setToast('Spend recorded');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this allocation?')) return;
    try {
      await delete_budget_allocation(id);
      setAllocations(allocations.filter(a => a.id !== id));
      setToast('Allocation deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (alloc: BudgetAllocationResponse) => {
    setEditing(alloc);
    setForm({ category: alloc.category, description: alloc.description, allocated_amount: alloc.allocated_amount, wave_id: alloc.wave_id, notes: alloc.notes });
    setShowModal(true);
  };
  const openSpend = (alloc: BudgetAllocationResponse) => {
    setEditing(alloc);
    setSpendAmount(0);
    setShowSpendModal(true);
  };
  const columns: Column<BudgetAllocationResponse>[] = [
    { key: 'category', header: 'Category' },
    { key: 'description', header: 'Description' },
    { key: 'allocated_amount', header: 'Allocated', render: (v) => `$${(v as number).toLocaleString()}` },
    { key: 'spent_amount', header: 'Spent', render: (v) => `$${(v as number).toLocaleString()}` },
    { key: 'remaining_amount', header: 'Remaining', render: (v) => `$${(v as number).toLocaleString()}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn-icon" onClick={() => openSpend(row)} title="Record Spend">💰</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon btn-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div className="page">
      <div className="page-header">
        <h1>Budget Allocations</h1>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ category: 'personnel', description: '', allocated_amount: 0 }); setShowModal(true); }}>+ Add Allocation</button>
      </div>
      <div className="filters">
        <select value={filters.wave_id} onChange={e => setFilters({ ...filters, wave_id: e.target.value })}>
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value as BudgetCategory | '' })}>
          <option value="">All Categories</option>
          {BUDGET_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : allocations.length === 0 ? <div className="empty-state">No budget allocations found.</div> : <DataTable data={allocations} columns={columns} />}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editing ? 'Edit Allocation' : 'Create Allocation'}</h2>
            <div className="form-group">
              <label>Category *</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as BudgetCategory })} disabled={!!editing}>
                {BUDGET_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description *</label>
              <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Allocated Amount *</label>
              <input type="number" value={form.allocated_amount} onChange={e => setForm({ ...form, allocated_amount: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Wave</label>
              <select value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">None</option>
                {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showSpendModal && editing && (
        <div className="modal-overlay" onClick={() => setShowSpendModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Record Spend</h2>
            <p>Category: {editing.category}</p>
            <p>Remaining: ${editing.remaining_amount.toLocaleString()}</p>
            <div className="form-group">
              <label>Spend Amount *</label>
              <input type="number" value={spendAmount} onChange={e => setSpendAmount(Number(e.target.value))} max={editing.remaining_amount} />
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setShowSpendModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRecordSpend}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}