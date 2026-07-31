import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role, Team } from '../types';
import { ROLE_OPTIONS, TEAM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: '',
    role: undefined,
    team: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [createForm, setCreateForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', team: 'migration', skills: null });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadMembers = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMembers(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_team_member(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', role: 'developer', team: 'migration', skills: null });
      setToast('Team member created successfully');
      loadMembers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editingMember) return;
    setSaving(true);
    try {
      await update_team_member(editingMember.id, editForm);
      setShowEditModal(false);
      setEditingMember(null);
      setToast('Team member updated successfully');
      loadMembers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (member: TeamMemberResponse) => {
    if (!window.confirm(`Delete team member "${member.name}"?`)) return;
    try {
      await delete_team_member(member.id);
      setToast('Team member deleted successfully');
      loadMembers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (member: TeamMemberResponse) => {
    try {
      await update_team_member(member.id, { is_active: !member.is_active });
      setToast(`Member ${member.is_active ? 'deactivated' : 'activated'}`);
      loadMembers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditForm({
      name: member.name,
      email: member.email,
      role: member.role,
      team: member.team,
      skills: member.skills,
      is_active: member.is_active,
    });
    setShowEditModal(true);
  };
  const getRolePillClass = (role: string) => {
    const map: Record<string, string> = {
      developer: 'pill-blue', tech_lead: 'pill-indigo', qa_engineer: 'pill-green',
      project_manager: 'pill-orange', architect: 'pill-purple',
    };
    return map[role] || 'pill-gray';
  };
  const getTeamPillClass = (team: string) => {
    const map: Record<string, string> = { migration: 'pill-purple', bau: 'pill-teal' };
    return map[team] || 'pill-gray';
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: (v, row) => (
      <span>
        <span className={`status-dot ${row.is_active ? 'active' : 'inactive'}`} />
        {String(v)}
      </span>
    )},
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${getRolePillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'team', header: 'Team', render: (v) => <span className={`pill ${getTeamPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'tasks_assigned', header: 'Assigned' },
    { key: 'tasks_completed', header: 'Completed' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <button className={`btn btn-secondary`} onClick={(e) => { e.stopPropagation(); handleToggleActive(row); }}>
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Team Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as Role || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.team || ''} onChange={(e) => setFilters((f) => ({ ...f, team: e.target.value as Team || undefined, page: 1 }))}>
          <option value="">All Teams</option>
          {TEAM_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading team members...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No team members found</div>
            <div className="empty-state-text">Add your first team member to get started</div>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Team Member</button>
          </div>
        ) : (
          <>
            <DataTable data={members} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {members.length} of {total} members</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={members.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Team Member</div>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={createForm.role} onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Team <span className="required">*</span></label>
                <select className="form-select" value={createForm.team} onChange={(e) => setCreateForm((f) => ({ ...f, team: e.target.value as Team }))}>
                  {TEAM_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <textarea className="form-textarea" value={createForm.skills || ''} onChange={(e) => setCreateForm((f) => ({ ...f, skills: e.target.value || null }))} placeholder="e.g. React, TypeScript, Node.js" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !createForm.name || !createForm.email} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingMember && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Team Member</div>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Team <span className="required">*</span></label>
                <select className="form-select" value={editForm.team || ''} onChange={(e) => setEditForm((f) => ({ ...f, team: e.target.value as Team }))}>
                  {TEAM_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <textarea className="form-textarea" value={editForm.skills || ''} onChange={(e) => setEditForm((f) => ({ ...f, skills: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={(e) => setEditForm((f) => ({ ...f, is_active: e.target.checked }))} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleEdit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}