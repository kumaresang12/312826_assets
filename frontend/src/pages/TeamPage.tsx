import { useState, useEffect } from 'react';
import { list_sales_reps, create_sales_rep, update_sales_rep, delete_sales_rep } from '../api-client';
import type { SalesRepResponse, SalesRepCreate, SalesRepUpdate, SalesRepListParams } from '../types';
import { TEAM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamPage() {
  const [reps, setReps] = useState<SalesRepResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SalesRepListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRep, setSelectedRep] = useState<SalesRepResponse | null>(null);
  const [createForm, setCreateForm] = useState<SalesRepCreate>({ name: '', email: '', team: 'enterprise' });
  const [editForm, setEditForm] = useState<SalesRepUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const loadData = async (params: SalesRepListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_sales_reps(params);
      setReps(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      const created = await create_sales_rep(createForm);
      setReps(prev => [created, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', team: 'enterprise' });
      setToast('Sales rep created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!selectedRep) return;
    try {
      const updated = await update_sales_rep(selectedRep.id, editForm);
      setReps(prev => prev.map(r => r.id === updated.id ? updated : r));
      setShowEditModal(false);
      setSelectedRep(null);
      setToast('Sales rep updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (rep: SalesRepResponse) => {
    if (!window.confirm(`Delete ${rep.name}?`)) return;
    try {
      await delete_sales_rep(rep.id);
      setReps(prev => prev.filter(r => r.id !== rep.id));
      setToast('Sales rep deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (rep: SalesRepResponse) => {
    setToggling(rep.id);
    try {
      const updated = await update_sales_rep(rep.id, { is_active: !rep.is_active });
      setReps(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast(updated.is_active ? 'Rep activated' : 'Rep deactivated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggling(null);
    }
  };
  const openEdit = (rep: SalesRepResponse) => {
    setSelectedRep(rep);
    setEditForm({ name: rep.name, phone: rep.phone, team: rep.team, max_capacity: rep.max_capacity, is_active: rep.is_active });
    setShowEditModal(true);
  };
  const getCapacityClass = (pct: number) => pct <= 60 ? 'capacity-low' : pct <= 80 ? 'capacity-medium' : 'capacity-high';
  const columns: Column<SalesRepResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'team', header: 'Team', render: v => <span className={`pill team-badge-${v}`}>{String(v)}</span> },
    { key: 'active_leads_count', header: 'Active Leads' },
    { key: 'capacity_percentage', header: 'Capacity', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="capacity-bar"><div className={`capacity-fill ${getCapacityClass(Number(v))}`} style={{ width: `${Math.min(Number(v), 100)}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'max_capacity', header: 'Max' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle-switch ${v ? 'active' : ''}`} onClick={e => { e.stopPropagation(); if (toggling !== row.id) handleToggleActive(row); }} style={{ opacity: toggling === row.id ? 0.5 : 1 }} />
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-icon btn-secondary" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-sm btn-icon btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Rep</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Name or email..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Team</label>
          <select className="select" value={filters.team || ''} onChange={e => setFilters(f => ({ ...f, team: e.target.value as SalesRepListParams['team'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEAM_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading team...</div> : error ? <div className="empty-state"><p>{error}</p></div> : reps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No team members found</div>
          <p>Add your first sales rep</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>+ Add Rep</button>
        </div>
      ) : (
        <>
          <DataTable<SalesRepResponse> data={reps} columns={columns} />
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Sales Rep</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Team</label><select className="form-select" value={createForm.team} onChange={e => setCreateForm(f => ({ ...f, team: e.target.value as SalesRepCreate['team'] }))}>{TEAM_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Max Capacity</label><input className="form-input" type="number" value={createForm.max_capacity || 20} onChange={e => setCreateForm(f => ({ ...f, max_capacity: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-checkbox-group"><input type="checkbox" checked={createForm.is_active !== false} onChange={e => setCreateForm(f => ({ ...f, is_active: e.target.checked }))} /> Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.email}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedRep && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Sales Rep</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Email (read-only)</label><input className="form-input" value={selectedRep.email} disabled /></div>
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Team</label><select className="form-select" value={editForm.team || ''} onChange={e => setEditForm(f => ({ ...f, team: e.target.value as SalesRepUpdate['team'] }))}>{TEAM_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Max Capacity</label><input className="form-input" type="number" value={editForm.max_capacity || ''} onChange={e => setEditForm(f => ({ ...f, max_capacity: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-checkbox-group"><input type="checkbox" checked={editForm.is_active !== false} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} /> Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}