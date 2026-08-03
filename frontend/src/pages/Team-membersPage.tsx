import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole, CertificationStatus } from '../types';
import { TEAM_ROLE_OPTIONS, CERTIFICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getRoleColor = (role: TeamRole) => {
  switch (role) {
    case 'react_engineer': return 'pill-blue';
    case 'angular_engineer': return 'pill-red';
    case 'qa_engineer': return 'pill-purple';
    case 'devops_engineer': return 'pill-orange';
    case 'ux_designer': return 'pill-pink';
    case 'tech_lead': return 'pill-indigo';
    default: return 'pill-gray';
  }
};
const getCertColor = (status: CertificationStatus) => {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-yellow';
    case 'certified': return 'pill-green';
    default: return 'pill-gray';
  }
};
export default function TeamMembersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [certDropdown, setCertDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: searchParams.get('search') || '',
    role: (searchParams.get('role') as TeamRole) || undefined,
    certification_status: (searchParams.get('certification_status') as CertificationStatus) || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  });
  const [formData, setFormData] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'react_engineer',
    certification_status: 'not_started',
    skills: ''
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadMembers();
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.role) params.set('role', filters.role);
    if (filters.certification_status) params.set('certification_status', filters.certification_status);
    if (filters.page && filters.page > 1) params.set('page', String(filters.page));
    setSearchParams(params);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: TeamMemberListParams = { ...filters };
      if (!cleanFilters.search) delete cleanFilters.search;
      if (!cleanFilters.role) delete cleanFilters.role;
      if (!cleanFilters.certification_status) delete cleanFilters.certification_status;
      const data = await list_team_members(cleanFilters);
      setMembers(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setDebounce(t);
  };
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_team_member(formData);
      setShowCreateModal(false);
      resetForm();
      setToast('Team member created successfully');
      loadMembers();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaving(true);
    try {
      await update_team_member(editingMember.id, formData as TeamMemberUpdate);
      setEditingMember(null);
      resetForm();
      setToast('Team member updated successfully');
      loadMembers();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteMember = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted successfully');
      loadMembers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCertChange = async (id: string, certification_status: CertificationStatus) => {
    try {
      await update_team_member(id, { certification_status });
      setMembers(members.map(m => m.id === id ? { ...m, certification_status } : m));
      setCertDropdown(null);
      setToast('Certification status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      role: member.role,
      certification_status: member.certification_status,
      skills: member.skills || ''
    });
  };
  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      role: 'react_engineer',
      certification_status: 'not_started',
      skills: ''
    });
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${getRoleColor(v as TeamRole)}`}>{String(v).replace(/_/g, ' ')}</span> },
    {
      key: 'certification_status', header: 'Certification', render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill ${getCertColor(v as CertificationStatus)}`} onClick={() => setCertDropdown(certDropdown === row.id ? null : row.id)}>
            {String(v).replace(/_/g, ' ')}
          </span>
          {certDropdown === row.id && (
            <div className="dropdown-menu">
              {CERTIFICATION_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={() => handleCertChange(row.id, s)}>{s.replace(/_/g, ' ')}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'skills', header: 'Skills', render: (v) => v || '—' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDeleteMember(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Team Member</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search team members..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as TeamRole || undefined, page: 1 })}>
            <option value="">All Roles</option>
            {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Certification</label>
          <select className="select" value={filters.certification_status || ''} onChange={e => setFilters({ ...filters, certification_status: e.target.value as CertificationStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {CERTIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading">Loading team members...</div>
      ) : error ? (
        <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>
      ) : (
        <>
          <DataTable<TeamMemberResponse> data={members} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          )}
        </>
      )}
      {(showCreateModal || editingMember) && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); setEditingMember(null); resetForm(); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingMember ? 'Edit Team Member' : 'Create Team Member'}</div>
              <button className="btn btn-icon" onClick={() => { setShowCreateModal(false); setEditingMember(null); resetForm(); }}>✕</button>
            </div>
            <form onSubmit={editingMember ? handleUpdateMember : handleCreateMember}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select className="form-select" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value as TeamRole })} required>
                    {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Certification Status</label>
                  <select className="form-select" value={formData.certification_status} onChange={e => setFormData({ ...formData, certification_status: e.target.value as CertificationStatus })}>
                    {CERTIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  <input className="form-input" value={formData.skills || ''} onChange={e => setFormData({ ...formData, skills: e.target.value })} placeholder="e.g., React, TypeScript, Node.js" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowCreateModal(false); setEditingMember(null); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}