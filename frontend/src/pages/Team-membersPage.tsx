import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS, COMPETENCY_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamPage() {
  const [items, setItems] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, competency_level: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'qa_engineer', competency_level: 'foundational', notes: null });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: TeamMemberListParams) => {
    setLoading(true);
    try { const res = await list_team_members({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => { if (debounce) clearTimeout(debounce); setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300)); };
  const handleCreate = async () => { try { await create_team_member(form); setShowModal(false); setForm({ name: '', email: '', role: 'qa_engineer', competency_level: 'foundational', notes: null }); setToast('Team member created'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleUpdate = async () => { if (!editItem) return; try { const updateData: TeamMemberUpdate = { name: form.name, email: form.email, role: form.role, competency_level: form.competency_level, notes: form.notes }; await update_team_member(editItem.id, updateData); setShowModal(false); setEditItem(null); setToast('Team member updated'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_team_member(id); setToast('Team member deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleTrainingToggle = async (item: TeamMember) => { try { await update_team_member(item.id, { training_completed: !item.training_completed }); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const openEdit = (item: TeamMember) => { setEditItem(item); setForm({ name: item.name, email: item.email, role: item.role, competency_level: item.competency_level, notes: item.notes }); setShowModal(true); };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'competency_level', header: 'Competency', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'training_completed', header: 'Training', render: (v, row) => (<input type="checkbox" checked={Boolean(v)} onChange={() => handleTrainingToggle(row)} onClick={e => e.stopPropagation()} style={{ cursor: 'pointer', accentColor: 'var(--success)' }} />) },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Team Members</h1><p className="page-subtitle">Manage your team</p></div><button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', email: '', role: 'qa_engineer', competency_level: 'foundational', notes: null }); setShowModal(true); }}>+ Add Team Member</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input type="text" className="input search-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Role</label><select className="input" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}><option value="">All Roles</option>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Competency</label><select className="input" value={filters.competency_level || ''} onChange={e => setFilters(f => ({ ...f, competency_level: e.target.value as TeamMemberListParams['competency_level'] || undefined, page: 1 }))}><option value="">All Levels</option>{COMPETENCY_LEVEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">👥</div><h3 className="empty-title">No Team Members Found</h3><p className="empty-message">Add your first team member</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Team Member</button></div>) : (
          <><DataTable data={items} columns={columns} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Role</label><select className="form-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as typeof form.role }))}>{ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Competency Level</label><select className="form-input" value={form.competency_level || 'foundational'} onChange={e => setForm(f => ({ ...f, competency_level: e.target.value as typeof form.competency_level }))}>{COMPETENCY_LEVEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}