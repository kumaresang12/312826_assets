import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';

export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [formData, setFormData] = useState<TeamMemberCreate>({ name: '', email: '', role: 'senior_developer', allocation_percentage: 100 });
  const [editFormData, setEditFormData] = useState<TeamMemberUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadMembers = async (params: TeamMemberListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadMembers(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_team_member(formData);
      setShowModal(false);
      setFormData({ name: '', email: '', role: 'senior_developer', allocation_percentage: 100 });
      setToast('Team member added');
      loadMembers(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditFormData({
      name: member.name, email: member.email, role: member.role,
      allocation_percentage: member.allocation_percentage, is_active: member.is_active
    });
  };

  const handleUpdate = async () => {
    if (!editingMember) return;
    setSaving(true);
    try {
      await update_team_member(editingMember.id, editFormData);
      setEditingMember(null);
      setToast('Team member updated');
      loadMembers(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try { await delete_team_member(id); setToast('Team member removed'); loadMembers(filters); }
    catch (e) { setToast((e as Error).message); }
  };

  const getRoleClass = (r: string) => {
    if (r === 'architect') return 'pill-purple';
    if (r === 'senior_developer') return 'pill-blue';
    if (r === 'qa_engineer') return 'pill-green';
    if (r === 'devops_engineer') return 'pill-amber';
    return 'pill-gray';
  };

  const formatRole = (r: string) => r.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : members.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">👥</div><div className="empty-state-text">No team members found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Member</button></div>
        ) : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Allocation %</th><th>Status</th><th>Modules</th><th>Actions</th></tr></thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 500 }}>{m.name}</td>
                    <td>{m.email}</td>
                    <td><span className={`pill ${getRoleClass(m.role)}`}>{formatRole(m.role)}</span></td>
                    <td>{m.allocation_percentage}%</td>
                    <td><span className={`pill ${m.is_active ? 'pill-green' : 'pill-gray'}`}>{m.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td>{m.assigned_modules_count}</td>
                    <td className="actions-cell">
                      <button className="btn btn-icon btn-sm" onClick={() => openEditModal(m)}>✏️</button>
                      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(m.id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {Math.ceil(total / 20)}</span>
              <button className="pagination-btn" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Team Member</h2><button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={formData.email} onChange={e => setFormData(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-select" value={formData.role} onChange={e => setFormData(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Allocation: {formData.allocation_percentage}%</label><input type="range" className="form-slider" min={10} max={100} value={formData.allocation_percentage} onChange={e => setFormData(f => ({ ...f, allocation_percentage: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !formData.name || !formData.email}>{saving ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Team Member</h2><button className="btn btn-icon" onClick={() => setEditingMember(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={editFormData.name || ''} onChange={e => setEditFormData(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={editFormData.email || ''} onChange={e => setEditFormData(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Role <span className="required">*</span></label><select className="form-select" value={editFormData.role || ''} onChange={e => setEditFormData(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Allocation: {editFormData.allocation_percentage}%</label><input type="range" className="form-slider" min={10} max={100} value={editFormData.allocation_percentage || 100} onChange={e => setEditFormData(f => ({ ...f, allocation_percentage: Number(e.target.value) }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editFormData.is_active ?? true} onChange={e => setEditFormData(f => ({ ...f, is_active: e.target.checked }))} /><label className="form-label" style={{ marginBottom: 0 }}>Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingMember(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}