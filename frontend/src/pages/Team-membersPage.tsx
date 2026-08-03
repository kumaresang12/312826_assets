import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const roleColors: Record<Role, string> = { senior_developer: 'pill-blue', mid_developer: 'pill-teal', junior_developer: 'pill-gray', qa_lead: 'pill-purple', consultant: 'pill-orange' };
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'mid_developer',
    allocation_percentage: 100,
    start_week: 1,
    end_week: null
  });
  useEffect(() => {
    loadMembers();
  }, [filters.role]);
  const loadMembers = async (searchTerm?: string) => {
    setLoading(true);
    try {
      const params: TeamMemberListParams = { ...filters };
      if (searchTerm !== undefined) params.search = searchTerm;
      const res = await list_team_members(params);
      setMembers(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    setFilters(f => ({ ...f, search: value }));
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => loadMembers(value), 300));
  };
  const openCreateModal = () => {
    setEditingMember(null);
    setForm({ name: '', email: '', role: 'mid_developer', allocation_percentage: 100, start_week: 1, end_week: null });
    setShowModal(true);
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      allocation_percentage: member.allocation_percentage,
      start_week: member.start_week,
      end_week: member.end_week
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingMember) {
        const updateData: TeamMemberUpdate = { ...form };
        const updated = await update_team_member(editingMember.id, updateData);
        setMembers(prev => prev.map(m => m.id === updated.id ? updated : m));
        setToast('Member updated');
      } else {
        const created = await create_team_member(form);
        setMembers(prev => [...prev, created]);
        setToast('Member created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers(prev => prev.filter(m => m.id !== id));
      setToast('Member deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${roleColors[v as Role]}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'allocation_percentage', header: 'Allocation', render: (v) => `${v}%` },
    { key: 'start_week', header: 'Start Week', render: (v) => `W${v}` },
    { key: 'end_week', header: 'End Week', render: (v) => v ? `W${v}` : '-' },
    { key: 'assigned_tasks_count', header: 'Tasks' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search members..." value={filters.search || ''} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as Role || undefined }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={members}
            columns={columns}
            actions={(row) => (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingMember ? 'Edit Member' : 'Add Member'}</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Allocation %</label>
                <input type="range" min="0" max="100" value={form.allocation_percentage || 100} onChange={e => setForm(f => ({ ...f, allocation_percentage: Number(e.target.value) }))} style={{ width: '100%' }} />
                <span>{form.allocation_percentage}%</span>
              </div>
              <div className="form-group">
                <label className="form-label">Start Week <span className="required">*</span></label>
                <input type="number" min="1" max="26" className="form-input" value={form.start_week} onChange={e => setForm(f => ({ ...f, start_week: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Week</label>
                <input type="number" min="1" max="26" className="form-input" value={form.end_week || ''} onChange={e => setForm(f => ({ ...f, end_week: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingMember ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}