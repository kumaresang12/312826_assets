import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole, Availability, Proficiency } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS, PROFICIENCY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'engineer',
    availability: 'available',
    skills: '',
    react_proficiency: 'beginner',
    training_completed: false,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams) => {
    try {
      setLoading(true);
      const data = await list_team_members(params);
      setMembers(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters.role, filters.availability]);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadData(filters); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [filters.search]);

  const handleCreate = async () => {
    try {
      const created = await create_team_member(form);
      setMembers([...members, created]);
      setShowModal(false);
      resetForm();
      setToast('Team member created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleUpdate = async () => {
    if (!editingMember) return;
    try {
      const updated = await update_team_member(editingMember.id, form as TeamMemberUpdate);
      setMembers(members.map((m) => (m.id === updated.id ? updated : m)));
      setShowModal(false);
      setEditingMember(null);
      resetForm();
      setToast('Team member updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers(members.filter((m) => m.id !== id));
      setToast('Team member deleted successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      availability: member.availability,
      skills: member.skills || '',
      react_proficiency: member.react_proficiency,
      training_completed: member.training_completed,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      name: '', email: '', role: 'engineer', availability: 'available', skills: '', react_proficiency: 'beginner', training_completed: false,
    });
  };

  const getAvailabilityPill = (a: Availability) => {
    const colors: Record<Availability, string> = { available: 'pill-green', partially_available: 'pill-yellow', unavailable: 'pill-red' };
    return <span className={`pill ${colors[a]}`}>{a.replace('_', ' ')}</span>;
  };

  const getProficiencyPill = (p: Proficiency) => {
    const colors: Record<Proficiency, string> = { beginner: 'pill-gray', intermediate: 'pill-blue', advanced: 'pill-purple', expert: 'pill-green' };
    return <span className={`pill ${colors[p]}`}>{p}</span>;
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => String(v).replace('_', ' ') },
    { key: 'availability', header: 'Availability', render: (v) => getAvailabilityPill(v as Availability) },
    { key: 'react_proficiency', header: 'React', render: (v) => getProficiencyPill(v as Proficiency) },
    { key: 'training_completed', header: 'Training', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'assigned_modules_count', header: 'Modules' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => navigate(`/team/${row.id}`)} title="View">👁️</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingMember(null); setShowModal(true); }}>
          + Add Team Member
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.role || ''}
          onChange={(e) => setFilters({ ...filters, role: (e.target.value as TeamRole) || undefined })}
        >
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => (<option key={r} value={r}>{r.replace('_', ' ')}</option>))}
        </select>
        <select
          className="filter-select"
          value={filters.availability || ''}
          onChange={(e) => setFilters({ ...filters, availability: (e.target.value as Availability) || undefined })}
        >
          <option value="">All Availability</option>
          {AVAILABILITY_OPTIONS.map((a) => (<option key={a} value={a}>{a.replace('_', ' ')}</option>))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : members.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-title">No team members found</div>
          <p>Add your first team member to get started</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowModal(true)}>
            + Add Team Member
          </button>
        </div>
      ) : (
        <DataTable<TeamMemberResponse> data={members} columns={columns} keyField="id" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingMember ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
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
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamRole })}>
                  {TEAM_ROLE_OPTIONS.map((r) => (<option key={r} value={r}>{r.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Availability</label>
                <select className="form-select" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value as Availability })}>
                  {AVAILABILITY_OPTIONS.map((a) => (<option key={a} value={a}>{a.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <input className="form-input" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="e.g., TypeScript, Redux, Testing" />
              </div>
              <div className="form-group">
                <label className="form-label">React Proficiency</label>
                <select className="form-select" value={form.react_proficiency} onChange={(e) => setForm({ ...form, react_proficiency: e.target.value as Proficiency })}>
                  {PROFICIENCY_OPTIONS.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.training_completed} onChange={(e) => setForm({ ...form, training_completed: e.target.checked })} />
                  <span>Training Completed</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingMember ? handleUpdate : handleCreate}>
                {editingMember ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}