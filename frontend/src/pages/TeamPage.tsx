import { useState, useEffect } from 'react';
import { list_sales_reps, create_sales_rep, update_sales_rep, delete_sales_rep } from '../api-client';
import type { SalesRepResponse, SalesRepListParams, SalesRepCreateRequest, SalesRepUpdateRequest } from '../types';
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
  const [filters, setFilters] = useState<SalesRepListParams>({ search: '', team: undefined, is_active: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRep, setSelectedRep] = useState<SalesRepResponse | null>(null);
  const [createForm, setCreateForm] = useState<SalesRepCreateRequest>({ name: '', email: '', team: 'enterprise_software', max_active_leads: 20, is_active: true });
  const [editForm, setEditForm] = useState<SalesRepUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const loadReps = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_sales_reps({ ...filters, page: p, page_size: 20 });
      setReps(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadReps(1); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleFilterChange = (key: keyof SalesRepListParams, value: string) => {
    if (key === 'is_active') {
      setFilters({ ...filters, is_active: value === '' ? undefined : value === 'true' });
    } else {
      setFilters({ ...filters, [key]: value || undefined });
    }
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_sales_rep(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', team: 'enterprise_software', max_active_leads: 20, is_active: true });
      showToast('Sales rep created successfully');
      loadReps(1);
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = async () => {
    if (!selectedRep) return;
    setSaving(true);
    try {
      await update_sales_rep(selectedRep.id, editForm);
      setShowEditModal(false);
      showToast('Sales rep updated successfully');
      loadReps();
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (rep: SalesRepResponse) => {
    if (!window.confirm(`Delete ${rep.name}?`)) return;
    try {
      await delete_sales_rep(rep.id);
      showToast('Sales rep deleted');
      loadReps();
    } catch (e) { showToast((e as Error).message); }
  };
  const handleToggleActive = async (rep: SalesRepResponse) => {
    try {
      await update_sales_rep(rep.id, { is_active: !rep.is_active });
      loadReps();
    } catch (e) { showToast((e as Error).message); }
  };
  const openEditModal = (rep: SalesRepResponse) => {
    setSelectedRep(rep);
    setEditForm({
      name: rep.name, email: rep.email, phone: rep.phone || undefined,
      team: rep.team, max_active_leads: rep.max_active_leads, is_active: rep.is_active
    });
    setShowEditModal(true);
  };
  const columns: Column<SalesRepResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'team', header: 'Team', render: v => <span className="pill pill-blue">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'active_leads_count', header: 'Active Leads', render: (v, row) => `${v} / ${row.max_active_leads}` },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={() => handleToggleActive(row)} />
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Rep</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email..." value={filters.search || ''} onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Team</label>
          <select className="filter-select" value={filters.team || ''} onChange={e => handleFilterChange('team', e.target.value)}>
            <option value="">All</option>
            {TEAM_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => handleFilterChange('is_active', e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner" /></div> : reps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏢</div>
          <div className="empty-state-text">No team members found</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add Rep</button>
        </div>
      ) : (
        <>
          <DataTable data={reps} columns={columns} />
          <div className="pagination">
            <span className="pagination-info">Showing {reps.length} of {total} reps</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => loadReps(page - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => loadReps(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Sales Rep</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={createForm.phone || ''} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Team</label>
                <select className="form-select" value={createForm.team} onChange={e => setCreateForm({ ...createForm, team: e.target.value as SalesRepCreateRequest['team'] })}>
                  {TEAM_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Max Active Leads</label>
                <input type="number" className="form-input" value={createForm.max_active_leads || 20} onChange={e => setCreateForm({ ...createForm, max_active_leads: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={createForm.is_active !== false} onChange={e => setCreateForm({ ...createForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name || !createForm.email}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedRep && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Sales Rep</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Team</label>
                <select className="form-select" value={editForm.team || ''} onChange={e => setEditForm({ ...editForm, team: e.target.value as SalesRepUpdateRequest['team'] })}>
                  {TEAM_OPTIONS.map(o => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Max Active Leads</label>
                <input type="number" className="form-input" value={editForm.max_active_leads || ''} onChange={e => setEditForm({ ...editForm, max_active_leads: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.is_active !== false} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}