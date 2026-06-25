import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const roleColors: Record<string, string> = { architect: 'pill-purple', frontend_engineer: 'pill-blue', qa_engineer: 'pill-green', devops_engineer: 'pill-orange', design_consultant: 'pill-pink', backend_support: 'pill-gray' };
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [createForm, setCreateForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'frontend_engineer', fte_allocation: 1.0 });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadMembers = async (p: number = page) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_team_members({ ...filters, page: p, page_size: 20 });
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
  useEffect(() => { loadMembers(1); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_team_member(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', email: '', role: 'frontend_engineer', fte_allocation: 1.0 });
      setToast('Team member added successfully');
      loadMembers(1);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingMember) return;
    try {
      await update_team_member(editingMember.id, editForm);
      setShowEditModal(false);
      setEditingMember(null);
      setToast('Team member updated successfully');
      loadMembers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (member: TeamMemberResponse) => {
    if (!window.confirm(`Delete team member "${member.name}"?`)) return;
    try {
      await delete_team_member(member.id);
      setToast('Team member deleted successfully');
      loadMembers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditForm({ name: member.name, email: member.email, role: member.role, fte_allocation: member.fte_allocation, skills: member.skills });
    setShowEditModal(true);
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${roleColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'fte_allocation', header: 'FTE', render: v => `${((v as number) * 100).toFixed(0)}%` },
    { key: 'assigned_task_count', header: 'Tasks' },
    { key: 'skills', header: 'Skills', render: v => v ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input type="text" placeholder="Search by name or email..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Role</span>
          <select value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined }))}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading team members...</div> : (
        <div className="card">
          {members.length === 0 ? <div className="empty-state">No team members found. <button className="btn btn-primary btn-sm" style={{ marginLeft: '0.5rem' }} onClick={() => setShowCreateModal(true)}>+ Add Member</button></div> : (
            <>
              <DataTable data={members} columns={columns} />
              {totalPages > 1 && (
                <div className="pagination">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadMembers(page - 1)}>← Prev</button>
                  <span>Page {page} of {totalPages} ({total} total)</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadMembers(page + 1)}>Next →</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Team Member</span>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role *</label>
                  <select value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>FTE Allocation *</label>
                  <input type="number" min="0.1" max="1" step="0.1" value={createForm.fte_allocation} onChange={e => setCreateForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Skills</label>
                <input value={createForm.skills || ''} onChange={e => setCreateForm(f => ({ ...f, skills: e.target.value || null }))} placeholder="e.g. React, TypeScript, Testing" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.email}>Add</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingMember && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Team Member</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role</label>
                  <select value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>FTE Allocation</label>
                  <input type="number" min="0.1" max="1" step="0.1" value={editForm.fte_allocation ?? ''} onChange={e => setEditForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Skills</label>
                <input value={editForm.skills || ''} onChange={e => setEditForm(f => ({ ...f, skills: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}