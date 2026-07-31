import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const ROLE_LABELS: Record<TeamRole, string> = {
  senior_engineer: 'Senior Engineer',
  mid_level_engineer: 'Mid-Level Engineer',
  qa_engineer: 'QA Engineer',
  devops_engineer: 'DevOps Engineer',
};
export default function TeamMembersPage() {
  const [items, setItems] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_level_engineer', react_proficiency: 1, is_active: true });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'mid_level_engineer', react_proficiency: 1, is_active: true });
    setModalOpen(true);
  };
  const openEdit = (item: TeamMember) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, react_proficiency: item.react_proficiency, is_active: item.is_active });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Team member updated');
      } else {
        const created = await create_team_member(form);
        setItems((prev) => [created, ...prev]);
        setToast('Team member created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Team member deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (item: TeamMember) => {
    try {
      const updated = await update_team_member(item.id, { is_active: !item.is_active });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const renderStars = (count: number) => (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`star ${n <= count ? 'filled' : ''}`}>★</span>
      ))}
    </div>
  );
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => ROLE_LABELS[v as TeamRole] || String(v) },
    { key: 'react_proficiency', header: 'React Proficiency', render: (v) => renderStars(Number(v)) },
    { key: 'assigned_components_count', header: 'Assigned', render: (v) => String(v) },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={() => handleToggleActive(row)} />
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: (e.target.value as TeamRole) || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as TeamRole }))}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">React Proficiency (1-5)</label>
                <select className="form-select" value={form.react_proficiency || 1} onChange={(e) => setForm((f) => ({ ...f, react_proficiency: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  <input type="checkbox" checked={form.is_active !== false} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} style={{ marginRight: '0.5rem' }} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}