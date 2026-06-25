import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role, OnboardingStatus } from '../types';
import { ROLE_OPTIONS, ONBOARDING_STATUS_OPTIONS } from '../types';
export default function TeamPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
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
  const handleCreate = async (data: TeamMemberCreate) => {
    try {
      await create_team_member(data);
      setShowCreateModal(false);
      setToast({ message: 'Member added', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleUpdate = async (data: TeamMemberUpdate) => {
    if (!editingMember) return;
    try {
      await update_team_member(editingMember.id, data);
      setEditingMember(null);
      setToast({ message: 'Member updated', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      setToast({ message: 'Member removed', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${getRolePillClass(v as string)}`}>{formatRole(v as string)}</span> },
    { key: 'onboarding_status', header: 'Onboarding', render: (v) => <span className={`pill ${getOnboardingPillClass(v as string)}`}>{formatStatus(v as string)}</span> },
    { key: 'python_experience_years', header: 'Python Exp.', render: (v) => v !== null ? `${v} yrs` : '-' },
    { key: 'satisfaction_score', header: 'Satisfaction', render: (v) => v !== null ? `${v}/10` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => setEditingMember(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Member</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as Role || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
        </select>
        <select className="filter-select" value={filters.onboarding_status || ''} onChange={e => setFilters(f => ({ ...f, onboarding_status: e.target.value as OnboardingStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={members} columns={columns} keyField="id" />}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showCreateModal && <CreateMemberModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />}
      {editingMember && <EditMemberModal member={editingMember} onClose={() => setEditingMember(null)} onSubmit={handleUpdate} />}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function CreateMemberModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: TeamMemberCreate) => void }) {
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer' });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Add Team Member</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })} required>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Python Experience (years)</label>
              <input className="form-input" type="number" min="0" max="50" value={form.python_experience_years ?? ''} onChange={e => setForm({ ...form, python_experience_years: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditMemberModal({ member, onClose, onSubmit }: { member: TeamMemberResponse; onClose: () => void; onSubmit: (data: TeamMemberUpdate) => void }) {
  const [form, setForm] = useState<TeamMemberUpdate>({
    name: member.name,
    email: member.email,
    role: member.role,
    onboarding_status: member.onboarding_status,
    python_experience_years: member.python_experience_years ?? undefined,
    satisfaction_score: member.satisfaction_score ?? undefined
  });
  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Edit Team Member</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Onboarding Status</label>
              <select className="form-select" value={form.onboarding_status} onChange={e => setForm({ ...form, onboarding_status: e.target.value as OnboardingStatus })}>
                {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{formatStatus(s)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Python Experience (years)</label>
              <input className="form-input" type="number" min="0" max="50" value={form.python_experience_years ?? ''} onChange={e => setForm({ ...form, python_experience_years: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Satisfaction Score (1-10)</label>
              <input className="form-input" type="number" min="1" max="10" value={form.satisfaction_score ?? ''} onChange={e => setForm({ ...form, satisfaction_score: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function getRolePillClass(role: string): string {
  switch (role) {
    case 'developer': return 'pill-blue';
    case 'tech_lead': return 'pill-purple';
    case 'architect': return 'pill-indigo';
    case 'devops': return 'pill-teal';
    case 'qa': return 'pill-cyan';
    default: return 'pill-gray';
  }
}
function getOnboardingPillClass(status: string): string {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-yellow';
    case 'completed': return 'pill-green';
    default: return 'pill-gray';
  }
}
function formatRole(role: string): string {
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}