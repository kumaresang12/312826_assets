import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_sales_reps, create_sales_rep, update_sales_rep, delete_sales_rep, get_sales_rep_workload } from '../api-client';
import type { SalesRep, SalesRepCreate, SalesRepUpdate, SalesRepListParams, WorkloadStats, RepTier } from '../types';
import { REP_TIER_OPTIONS } from '../types';
export default function SalesRepsPage() {
  const [reps, setReps] = useState<SalesRep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<SalesRepListParams>({ search: '', tier: undefined, territory: '', is_active: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingRep, setEditingRep] = useState<SalesRep | null>(null);
  const [form, setForm] = useState<SalesRepCreate>({ first_name: '', last_name: '', email: '', phone: '', tier: 'Standard', territory: '', max_hot_leads: 15, max_warm_leads: 25 });
  const [saving, setSaving] = useState(false);
  const [showWorkload, setShowWorkload] = useState(false);
  const [workload, setWorkload] = useState<WorkloadStats | null>(null);
  const [loadingWorkload, setLoadingWorkload] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: SalesRepListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_sales_reps(params);
      setReps(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = () => {
    setEditingRep(null);
    setForm({ first_name: '', last_name: '', email: '', phone: '', tier: 'Standard', territory: '', max_hot_leads: 15, max_warm_leads: 25 });
    setShowModal(true);
  };
  const handleEdit = (rep: SalesRep) => {
    setEditingRep(rep);
    setForm({ first_name: rep.first_name, last_name: rep.last_name, email: rep.email, phone: rep.phone || '', tier: rep.tier, territory: rep.territory, max_hot_leads: rep.max_hot_leads, max_warm_leads: rep.max_warm_leads });
    setShowModal(true);
  };
  const handleDelete = async (rep: SalesRep) => {
    if (!window.confirm(`Delete sales rep "${rep.first_name} ${rep.last_name}"?`)) return;
    try {
      await delete_sales_rep(rep.id);
      setReps(r => r.filter(x => x.id !== rep.id));
      setToast('Sales rep deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (rep: SalesRep) => {
    try {
      const updated = await update_sales_rep(rep.id, { is_active: !rep.is_active });
      setReps(r => r.map(x => x.id === updated.id ? updated : x));
      setToast(`Rep ${updated.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleViewWorkload = async (rep: SalesRep) => {
    setLoadingWorkload(true);
    setShowWorkload(true);
    try {
      const stats = await get_sales_rep_workload(rep.id);
      setWorkload(stats);
    } catch (e) {
      setToast((e as Error).message);
      setShowWorkload(false);
    } finally {
      setLoadingWorkload(false);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRep) {
        const updateData: SalesRepUpdate = { first_name: form.first_name, last_name: form.last_name, phone: form.phone || null, tier: form.tier, territory: form.territory, max_hot_leads: form.max_hot_leads, max_warm_leads: form.max_warm_leads };
        const updated = await update_sales_rep(editingRep.id, updateData);
        setReps(r => r.map(x => x.id === updated.id ? updated : x));
        setToast('Sales rep updated');
      } else {
        const created = await create_sales_rep(form);
        setReps(r => [created, ...r]);
        setToast('Sales rep created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getCapacityClass = (percent: number) => {
    if (percent < 60) return 'low';
    if (percent < 85) return 'medium';
    return 'high';
  };
  const columns: Column<SalesRep>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`pill ${v === 'Senior' ? 'pill-senior' : 'pill-standard'}`}>{v as string}</span> },
    { key: 'territory', header: 'Territory' },
    { key: 'current_hot_leads', header: 'Hot Leads', render: (_, row) => `${row.current_hot_leads}/${row.max_hot_leads}` },
    { key: 'current_warm_leads', header: 'Warm Leads', render: (_, row) => `${row.current_warm_leads}/${row.max_warm_leads}` },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }}>
        <div className="toggle-knob"></div>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); handleViewWorkload(row); }}>Workload</button>
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sales Reps</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Rep</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search reps..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.tier || ''} onChange={(e) => setFilters(f => ({ ...f, tier: e.target.value as RepTier || undefined, page: 1 }))}>
          <option value="">All Tiers</option>
          {REP_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Territory" value={filters.territory || ''} onChange={(e) => setFilters(f => ({ ...f, territory: e.target.value || undefined, page: 1 }))} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={filters.is_active === true} onChange={(e) => setFilters(f => ({ ...f, is_active: e.target.checked ? true : undefined, page: 1 }))} />
          Active only
        </label>
      </div>
      <div className="card">
        <DataTable data={reps} columns={columns} loading={loading} emptyMessage="No sales reps found. Create your first rep!" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingRep ? 'Edit Sales Rep' : 'New Sales Rep'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label required">First Name</label><input type="text" className="form-input" required value={form.first_name} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Last Name</label><input type="text" className="form-input" required value={form.last_name} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" required value={form.email} disabled={!!editingRep} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label required">Tier</label>
                    <select className="form-select" required value={form.tier} onChange={(e) => setForm(f => ({ ...f, tier: e.target.value as RepTier }))}>
                      {REP_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label required">Territory</label><input type="text" className="form-input" required value={form.territory} onChange={(e) => setForm(f => ({ ...f, territory: e.target.value }))} /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group"><label className="form-label">Max Hot Leads</label><input type="number" className="form-input" min={0} value={form.max_hot_leads ?? 15} onChange={(e) => setForm(f => ({ ...f, max_hot_leads: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Max Warm Leads</label><input type="number" className="form-input" min={0} value={form.max_warm_leads ?? 25} onChange={(e) => setForm(f => ({ ...f, max_warm_leads: Number(e.target.value) }))} /></div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showWorkload && (
        <div className="modal-overlay" onClick={() => setShowWorkload(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Workload Stats</h2>
              <button className="icon-btn" onClick={() => setShowWorkload(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              {loadingWorkload ? (
                <div className="loading">Loading workload...</div>
              ) : workload ? (
                <div>
                  <h3 style={{ marginBottom: 16 }}>{workload.rep_name}</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-label">Hot Leads Capacity</div>
                      <div className="detail-value">{workload.current_hot_leads} / {workload.max_hot_leads}</div>
                      <div className="workload-bar" style={{ marginTop: 8 }}>
                        <div className={`workload-fill ${getCapacityClass(workload.hot_capacity_percent)}`} style={{ width: `${Math.min(workload.hot_capacity_percent, 100)}%` }}></div>
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Warm Leads Capacity</div>
                      <div className="detail-value">{workload.current_warm_leads} / {workload.max_warm_leads}</div>
                      <div className="workload-bar" style={{ marginTop: 8 }}>
                        <div className={`workload-fill ${getCapacityClass(workload.warm_capacity_percent)}`} style={{ width: `${Math.min(workload.warm_capacity_percent, 100)}%` }}></div>
                      </div>
                    </div>
                    <div className="detail-item"><div className="detail-label">Pending Tasks</div><div className="detail-value">{workload.pending_tasks}</div></div>
                    <div className="detail-item"><div className="detail-label">Overdue Tasks</div><div className="detail-value" style={{ color: workload.overdue_tasks > 0 ? 'var(--red)' : undefined }}>{workload.overdue_tasks}</div></div>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowWorkload(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}