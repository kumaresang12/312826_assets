import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberRequest, TeamRole, TeamStatus } from '../types';
import { TEAM_ROLE_OPTIONS, TEAM_STATUS_OPTIONS } from '../types';

function TeamMembersPage() {
  const navigate = useNavigate();
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<TeamRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<TeamStatus | ''>('');
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [formData, setFormData] = useState<TeamMemberRequest>({
    name: '',
    email: '',
    role: 'developer',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadTeamMembers();
  }, [roleFilter, statusFilter]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTeamMembers = async () => {
    try {
      setLoading(true);
      const data = await get_team_members(roleFilter || undefined, statusFilter || undefined);
      setTeamMembers(data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMember) {
        const updated = await update_team_member(editingMember.id, formData);
        setTeamMembers(teamMembers.map(m => m.id === updated.id ? updated : m));
        setToast('Team member updated successfully');
      } else {
        const created = await create_team_member(formData);
        setTeamMembers([created, ...teamMembers]);
        setToast('Team member created successfully');
      }
      closeModal();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setTeamMembers(teamMembers.filter(m => m.id !== id));
      setToast('Team member deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (member: TeamMemberResponse, newStatus: TeamStatus) => {
    try {
      const updated = await update_team_member(member.id, { ...member, status: newStatus });
      setTeamMembers(teamMembers.map(m => m.id === updated.id ? updated : m));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingMember(null);
    setFormData({
      name: '',
      email: '',
      role: 'developer',
      status: 'active'
    });
    setShowModal(true);
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      role: member.role,
      status: member.status,
      skills: member.skills,
      hourly_rate: member.hourly_rate
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMember(null);
  };

  const getRoleBadgeClass = (role: TeamRole) => {
    switch (role) {
      case 'architect': return 'badge-purple';
      case 'developer': return 'badge-blue';
      case 'tester': return 'badge-green';
      case 'designer': return 'badge-pink';
      case 'pm': return 'badge-orange';
      case 'scrum_master': return 'badge-teal';
      default: return 'badge-gray';
    }
  };

  const getStatusBadgeClass = (status: TeamStatus) => {
    switch (status) {
      case 'active': return 'badge-green';
      case 'inactive': return 'badge-gray';
      case 'on_leave': return 'badge-yellow';
      default: return 'badge-gray';
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const columns: Column<TeamMemberResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (_, member) => (
        <div className="flex items-center gap-3">
          <div
            className="rounded-full w-8 h-8 flex items-center justify-center text-white text-sm font-medium"
            style={{ 
              background: `hsl(${member.name.charCodeAt(0) * 137.508 % 360}, 50%, 50%)`,
              width: '32px',
              height: '32px'
            }}
          >
            {getInitials(member.name)}
          </div>
          {member.name}
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`badge ${getRoleBadgeClass(value as TeamRole)}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, member) => (
        <select
          value={member.status}
          onChange={(e) => handleStatusChange(member, e.target.value as TeamStatus)}
          className={`badge ${getStatusBadgeClass(member.status)}`}
          style={{ border: 'none', background: 'transparent' }}
        >
          {TEAM_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => Array.isArray(value) ? value.join(', ') : 'N/A'
    },
    {
      key: 'assigned_components',
      header: 'Assigned Components',
      render: (value, member) => (
        <button
          onClick={() => navigate(`/components?assigned_to=${member.id}`)}
          className="text-primary-color hover:underline"
        >
          {value}
        </button>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, member) => (
        <div className="flex gap-2">
          <button
            onClick={() => openEditModal(member)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(member.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Member
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Role</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as TeamRole | '')}
            className="form-select"
          >
            <option value="">All Roles</option>
            {TEAM_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>
                {role.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TeamStatus | '')}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {TEAM_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={teamMembers}
        columns={columns}
        loading={loading}
        emptyMessage="No team members found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMember ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <button onClick={closeModal} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as TeamRole })}
                    className="form-select"
                    required
                  >
                    {TEAM_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>
                        {role.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={formData.status || 'active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as TeamStatus })}
                    className="form-select"
                  >
                    {TEAM_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (comma-separated)</label>
                  <input
                    type="text"
                    value={Array.isArray(formData.skills) ? formData.skills.join(', ') : ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      skills: e.target.value ? e.target.value.split(',').map(s => s.trim()) : undefined 
                    })}
                    className="form-input"
                    placeholder="React, TypeScript, Node.js"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hourly Rate</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.hourly_rate || ''}
                    onChange={(e) => setFormData({ ...formData, hourly_rate: Number(e.target.value) || undefined })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" onClick={closeModal} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingMember ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default TeamMembersPage;