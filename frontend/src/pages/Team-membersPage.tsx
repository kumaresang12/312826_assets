import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole, Availability } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const availabilityPillClass = (a: Availability) => {
  const map: Record<Availability, string> = { available: 'pill-green', busy: 'pill-yellow', on_leave: 'pill-gray' };
  return map[a] || 'pill-gray';
};
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'frontend_engineer', availability: 'available', allocation_percent: 100, skills: [] });
  const [skillsInput, setSkillsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (p: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(p);
      setMembers(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters((f) => ({ ...f, search: searchInput || undefined, page: 1 })); }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [searchInput]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ name: '', email: '', role: 'frontend_engineer', availability: 'available', allocation_percent: 100, skills: [] }); setSkillsInput(''); setModalOpen(true); };
  const openEdit = (m: TeamMemberResponse) => { setEditItem(m); setForm({ name: m.name, email: m.email, role: m.role, availability: m.availability, allocation_percent: m.allocation_percent, skills: m.skills }); setSkillsInput(m.skills.join(', ')); setModalOpen(true); };
  const handleSubmit = async () => {
    const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    const data = { ...form, skills };
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, data as TeamMemberUpdate);
        setMembers((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));
        setToast('Team member updated');
      } else {
        const created = await create_team_member(data);
        setMembers((ms) => [created, ...ms]);
        setTotal((t) => t + 1);
        setToast('Team member created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers((ms) => ms.filter((m) => m.id !== id));
      setTotal((t) => t - 1);
      setToast('Team member deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => String(v).replace('_', ' ') },
    { key: 'availability', header: 'Availability', render: (v) => <span className={`pill ${availabilityPillClass(v as Availability)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'allocation_percent', header: 'Allocation', render: (v) => `${v}%` },
    { key: 'skills', header: 'Skills', render: (v) => {
      const skills = v as string[];
      const visible = skills.slice(0, 3);
      const more = skills.length - 3;
      return (<div className="tags-container">{visible.map((s, i) => <span key={i} className="tag">{s}</span>)}{more > 0 && <span className="tag">+{more} more</span>}</div>);
    }},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: (e.target.value || undefined) as TeamRole | undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.availability || ''} onChange={(e) => setFilters((f) => ({ ...f, availability: (e.target.value || undefined) as Availability | undefined, page: 1 }))}>
          <option value="">All Availability</option>
          {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={members} columns={columns} actions={(row) => (
            <>
              <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
        )}
        {total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamRole })}>
                    {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Availability</label>
                  <select className="form-select" value={form.availability || 'available'} onChange={(e) => setForm({ ...form, availability: e.target.value as Availability })}>
                    {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allocation (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.allocation_percent ?? 100} onChange={(e) => setForm({ ...form, allocation_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Skills (comma-separated)</label>
                <input className="form-input" placeholder="React, TypeScript, Angular..." value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.email}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}