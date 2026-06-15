import { useState, useEffect } from 'react';
import { list_budget_items, create_budget_item, update_budget_item, delete_budget_item, get_budget_summary, list_waves } from '../api-client';
import type { BudgetItemResponse, BudgetItemCreateRequest, BudgetItemUpdateRequest, BudgetItemListParams, BudgetSummaryResponse, WaveResponse } from '../types';
import { BUDGET_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BudgetItemsPage() {
  const [items, setItems] = useState<BudgetItemResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [summary, setSummary] = useState<BudgetSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BudgetItemListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BudgetItemResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<BudgetItemCreateRequest>({ name: '', category: 'personnel', amount: 0 });
  const [searchInput, setSearchInput] = useState('');
  const loadData = async () => {
    setLoading(true);
    try {
      const [budget, w, s] = await Promise.all([list_budget_items(filters), list_waves(), get_budget_summary()]);
      setItems(budget.items);
      setWaves(w.items);
      setSummary(s);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_budget_item(form);
      setShowModal(false);
      setForm({ name: '', category: 'personnel', amount: 0 });
      loadData();
      setToast('Budget item created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: BudgetItemUpdateRequest = { name: form.name, description: form.description, category: form.category, amount: form.amount, spent: form.spent };
      await update_budget_item(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      setToast('Budget item updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: BudgetItemResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try { await delete_budget_item(item.id); loadData(); setToast('Budget item deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: BudgetItemResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, category: item.category, amount: item.amount, wave_id: item.wave_id || undefined, description: item.description || '', spent: item.spent });
    setShowModal(true);
  };
  const getCategoryPill = (c: string) => {
    const colors: Record<string, string> = { personnel: 'pill-blue', infrastructure: 'pill-orange', tooling: 'pill-green', training: 'pill-yellow', contingency: 'pill-gray' };
    return <span className={`pill ${colors[c]}`}>{c}</span>;
  };
  const formatCurrency = (v: number) => `$${v.toLocaleString()}`;
  const columns: Column<BudgetItemResponse>[] = [
    { key: 'name', header: 'Name', render: v => <strong>{String(v)}</strong> },
    { key: 'category', header: 'Category', render: v => getCategoryPill(String(v)) },
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'amount', header: 'Budget', render: v => formatCurrency(Number(v)) },
    { key: 'spent', header: 'Spent', render: v => formatCurrency(Number(v)) },
    { key: 'remaining', header: 'Remaining', render: v => <span style={{ color: Number(v) < 0 ? 'var(--accent-red)' : 'inherit' }}>{formatCurrency(Number(v))}</span> },
    { key: 'utilization_percentage', header: 'Utilization', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${Math.min(Number(v), 100)}%`, background: Number(v) > 100 ? 'var(--accent-red)' : Number(v) > 80 ? 'var(--accent-yellow)' : 'var(--accent-green)' }}></div></div>
        <span>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Budget Item' : 'Add Budget Item'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Name <span className="required">*</span></label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category <span className="required">*</span></label>
              <select className="select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as typeof form.category })}>
                {BUDGET_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Wave</label>
              <select className="select" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || undefined })}>
                <option value="">No wave</option>
                {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Budget Amount <span className="required">*</span></label>
              <input type="number" className="input" min={0} value={form.amount} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Spent</label>
              <input type="number" className="input" min={0} value={form.spent || 0} onChange={e => setForm({ ...form, spent: Number(e.target.value) })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="input textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
        </div>
      </div>
    </div>
  );
  const filteredItems = searchInput ? items.filter(item => item.name.toLowerCase().includes(searchInput.toLowerCase())) : items;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Budget</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', category: 'personnel', amount: 0 }); setShowModal(true); }}>+ Add Budget Item</button>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card kpi-card">
            <div className="stat-label">Total Budget</div>
            <div className="stat-value">{formatCurrency(summary.total_budget)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Spent</div>
            <div className="stat-value" style={{ color: 'var(--accent-orange)' }}>{formatCurrency(summary.total_spent)}</div>
            <div className="progress-bar" style={{ marginTop: '8px' }}><div className="progress-fill" style={{ width: `${summary.utilization_percentage}%`, background: summary.utilization_percentage > 90 ? 'var(--accent-red)' : summary.utilization_percentage > 75 ? 'var(--accent-yellow)' : 'var(--gradient-start)' }}></div></div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Remaining</div>
            <div className="stat-value" style={{ color: summary.total_remaining < 0 ? 'var(--accent-red)' : 'var(--accent-green)' }}>{formatCurrency(summary.total_remaining)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Utilization</div>
            <div className="stat-value">{summary.utilization_percentage.toFixed(1)}%</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="filters-bar">
          <input className="input" placeholder="Search budget items..." value={searchInput} onChange={e => setSearchInput(e.target.value)} style={{ maxWidth: '250px' }} />
          <select className="select" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: (e.target.value as BudgetItemListParams['category']) || undefined })}>
            <option value="">All Categories</option>
            {BUDGET_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters({ ...filters, wave_id: e.target.value || undefined })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading budget items...</div> : filteredItems.length === 0 ? <div className="empty-state">No budget items found.</div> : <DataTable<BudgetItemResponse> data={filteredItems} columns={columns} />}
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}