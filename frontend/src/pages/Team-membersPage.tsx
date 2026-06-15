import React, { useState, useEffect, useCallback } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberListParams } from '../types';

const TeamMembersPage: React.FC = () => {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', is_active: undefined, page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [formData, setFormData] = useState<TeamMemberCreateRequest>({ name: '', email: '', avatar_url: null, is_active: true });
  const [updateFormData, setUpdateFormData] = useState<TeamMemberUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadMembers = useCallback(async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers(filters);
  }, [filters, loadMembers]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    if (!formData.name.trim() || !formData.email.trim()) return;
    setSubmitting(true);
    try {
      await create_team_member(formData);
      showToast('Team member added successfully', 'success');
      setShowCreateModal(false);
      setFormData({ name: '', email: '', avatar_url: null, is_active: true });
      loadMembers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingMember) return;
    setSubmitting(true);
    try {
      await update_team_member(editingMember.id, updateFormData);
      showToast('Team member updated successfully', 'success');
      setEditingMember(null);
      loadMembers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this team member?')) return;
    try {
      await delete_team_member(id);
      showToast('Team member removed successfully', 'success');
      loadMembers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleToggleActive = async (member: TeamMemberResponse) => {
    try {
      await update_team_member(member.id, { is_active: !member.is_active });
      setMembers(prev => prev.map(m => m.id === member.id ? { ...m, is_active: !m.is_active } : m));
      showToast(`Member ${!member.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setUpdateFormData({
      name: member.name,
      email: member.email,
      avatar_url: member.avatar_url,
      is_active: member.is_active
    });
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Members</h1>
          <p className="page-subtitle">{total} total members</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Add Member
        </button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name or email..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.is_active === undefined ? '' : String(filters.is_active)}
          onChange={(e) => setFilters(prev => ({ ...prev, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Created</th>
                <th style={{ width: 120 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <tr key={i}>
                    {[1, 2, 3, 4, 5].map(j => (
                      <td key={j}><div className="skeleton" style={{ height: 20, width: j === 1 ? '70%' : '50%' }} /></td>
                    ))}
                  </tr>
                ))
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
                        </svg>
                      </div>
                      <h3 className="empty-state-title">No team members found</h3>
                      <p className="empty-state-text">Add your first team member to get started</p>
                      <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Add Member</button>
                    </div>
                  </td>
                </tr>
              ) : (
                members.map(member => (
                  <tr key={member.id}>
                    <td>
                      <div className="assignee-cell">
                        <div className="avatar">{member.name.charAt(0).toUpperCase()}</div>
                        <span className="assignee-name">{member.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{member.email}</td>
                    <td>
                      <div
                        className={`toggle-switch ${member.is_active ? 'active' : ''}`}
                        onClick={() => handleToggleActive(member)}
                        title={member.is_active ? 'Click to deactivate' : 'Click to activate'}
                      />
                    </td>
                    <td style={{ color: 'var(--color-text-muted)' }}>{formatDate(member.created_at)}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="action-btn" onClick={() => openEditModal(member)} title="Edit">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        </button>
                        <button className="action-btn danger" onClick={() => handleDelete(member.id)} title="Remove">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">
              Showing {(page - 1) * (filters.page_size || 20) + 1} - {Math.min(page * (filters.page_size || 20), total)} of {total}
            </span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = page <= 3 ? i + 1 : page + i - 2;
                if (p < 1 || p > totalPages) return null;
                return (
                  <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(prev => ({ ...prev, page: p }))}>{p}</button>
                );
              })}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} placeholder="Enter full name" />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={formData.email} onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} placeholder="Enter email address" />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="text" className="form-input" value={formData.avatar_url || ''} onChange={(e) => setFormData(prev => ({ ...prev, avatar_url: e.target.value || null }))} placeholder="https://example.com/avatar.jpg" />
              </div>
              <div className="form-group">
                <div className="form-checkbox-wrapper">
                  <input type="checkbox" className="checkbox" checked={formData.is_active} onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))} id="is_active" />
                  <label className="form-checkbox-label" htmlFor="is_active">Active member</label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !formData.name.trim() || !formData.email.trim()}>
                {submitting ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setEditingMember(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={updateFormData.name || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={updateFormData.email || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input type="text" className="form-input" value={updateFormData.avatar_url || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, avatar_url: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <div className="form-checkbox-wrapper">
                  <input type="checkbox" className="checkbox" checked={updateFormData.is_active ?? true} onChange={(e) => setUpdateFormData(prev => ({ ...prev, is_active: e.target.checked }))} id="edit_is_active" />
                  <label className="form-checkbox-label" htmlFor="edit_is_active">Active member</label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingMember(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};

export default TeamMembersPage;