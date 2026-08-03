import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const roleColors: Record<string, string> = { frontend_engineer: 'pill-blue', design_system_specialist: 'pill-purple', tech_lead: 'pill-green', qa_engineer: 'pill-orange' };
export default function TeamPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, is_active: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'frontend_engineer', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(p);
      setMembers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', email: '', role: 'frontend_engineer', is_active: true }); setShowModal(true); };
  const openEdit = (item: TeamMemberResponse) => { setEditItem(item); setForm({ name: item.name, email: item.email, role: item.role, avatar_url: item.avatar_url, is_active: item.is_active }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setMembers(m => m.map(x => x.id === updated.id ? updated : x));
        showToast('Member updated');
      } else {
        await create_team_member(form);
        loadData(filters);
        showToast('Member created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try { await delete_team_member(id); setMembers(m => m.filter(x => x.id !== id)); showToast('Member deleted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const toggleActive = async (item: TeamMemberResponse) => {
    try {
      const updated = await update_team_member(item.id, { is_active: !item.is_active });
      setMembers(m => m.map(x => x.id === updated.id ? updated : x));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div className="avatar">
          {row.avatar_url ? <img src={row.avatar_url} alt={String(v)} /> : String(v).split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
        </div>
        {v}
      </div>
    )},
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${roleColors[String(v)]}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); toggleActive(row); }}>
        <span className={`active-dot ${v ? 'active' : 'inactive'}`}></span>
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'assigned_task_count', header: 'Tasks', render: (v) => v },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Team Members ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={members} columns={columns} loading={loading} emptyMessage="No team members found. Click 'Add Member' to create one." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Member' : 'Add Member'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Avatar URL</label><input className="form-input" value={form.avatar_url || ''} onChange={e => setForm(f => ({ ...f, avatar_url: e.target.value || undefined }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || !form.name || !form.email} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}