import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_team_members, 
  create_team_member, 
  update_team_member, 
  delete_team_member 
} from '../api-client';
import type { 
  TeamMemberResponse, 
  TeamMemberListParams,
  CreateTeamMemberRequest,
  UpdateTeamMemberRequest
} from '../types';
import { 
  TEAM_MEMBER_ROLE_OPTIONS,
  TeamMemberRole
} from '../types';

export default function TeamPage() {
  const navigate = useNavigate();
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [formData, setFormData] = useState<CreateTeamMemberRequest>({
    name: '',
    email: '',
    role: 'engineer',
    is_active: true,
    hourly_rate: null,
    skills: []
  });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTeamMembers = async (params: TeamMemberListParams = filters) => {
    try {
      setLoading(true);
      const members = await get_team_members(params);
      setTeamMembers(members);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeamMembers();
  }, []);

  useEffect(() => {
    loadTeamMembers(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof TeamMemberListParams, value: string | boolean) => {
    const newFilters = { 
      ...filters, 
      [key]: value === '' || value === 'all' ? undefined : value
    };
    setFilters(newFilters);
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    
    const timeout = setTimeout(() => {
      handleFilterChange('search', value);
    }, 300);
    
    setSearchDebounce(timeout);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning('create');
    try {
      const newMember = await create_team_member(formData);
      setTeamMembers([newMember, ...teamMembers]);
      setShowCreateModal(false);
      setFormData({
        name: '',
        email: '',
        role: 'engineer',
        is_active: true,
        hourly_rate: null,
        skills: []
      });
      setToast('Team member created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    
    setRunning('edit');
    try {
      const updatedMember = await update_team_member(editingMember.id, formData as UpdateTeamMemberRequest);
      setTeamMembers(teamMembers.map(m => m.id === editingMember.id ? updatedMember : m));
      setEditingMember(null);
      setToast('Team member updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    
    setRunning(id);
    try {
      await delete_team_member(id);
      setTeamMembers(teamMembers.filter(m => m.id !== id));
      setToast('Team member deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    setRunning(id);
    try {
      const member = teamMembers.find(m => m.id === id);
      if (!member) return;
      
      const updateData = { ...member, is_active: !isActive } as UpdateTeamMemberRequest;
      const updatedMember = await update_team_member(id, updateData);
      setTeamMembers(teamMembers.map(m => m.id === id ? updatedMember : m));
      setToast(`Member ${!isActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      email: member.email,
      role: member.role,
      is_active: member.is_active,
      hourly_rate: member.hourly_rate,
      skills: member.skills || []
    });
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingMember(null);
    setFormData({
      name: '',
      email: '',
      role: 'engineer',
      is_active: true,
      hourly_rate: null,
      skills: []
    });
  };

  const columns: Column<TeamMemberResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => (
        <span className={`role-badge role-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (value, row) => (
        <button
          onClick={() => handleToggleActive(row.id, Boolean(value))}
          disabled={running === row.id}
          style={{
            background: value ? 'var(--color-success)' : 'var(--color-gray)',
            color: 'var(--color-white)',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '0.25rem 0.5rem',
            fontSize: '0.75rem',
            cursor: 'pointer'
          }}
        >
          {running === row.id ? 'Updating...' : (value ? 'Active' : 'Inactive')}
        </button>
      )
    },
    {
      key: 'assigned_components_count',
      header: 'Assigned Components'
    },
    {
      key: 'hourly_rate',
      header: 'Hourly Rate',
      render: (value) => value ? `$${Number(value).toFixed(2)}` : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/team-members/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(row.id)}
            disabled={running === row.id}
          >
            {running === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => loadTeamMembers()}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Member
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="select"
            value={filters.role || 'all'}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="all">All Roles</option>
            {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            <input
              type="checkbox"
              id="active-filter"
              className="checkbox"
              checked={filters.is_active === true}
              onChange={(e) => handleFilterChange('is_active', e.target.checked)}
            />
            <label htmlFor="active-filter">Active only</label>
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="search"
            className="input"
            placeholder="Search team members..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <DataTable 
        data={teamMembers}
        columns={columns}
        loading={loading}
        emptyMessage="No team members found."
      />

      {(showCreateModal || editingMember) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingMember ? 'Edit Team Member' : 'Create Team Member'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingMember ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as TeamMemberRole })}
                    required
                  >
                    {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      id="is-active"
                      className="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    />
                    <label htmlFor="is-active" className="form-label">Active <span className="required">*</span></label>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Hourly Rate</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={formData.hourly_rate || ''}
                    onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (JSON array)</label>
                  <textarea
                    className="form-textarea"
                    placeholder='["React", "TypeScript", "Node.js"]'
                    value={JSON.stringify(formData.skills || [])}
                    onChange={(e) => {
                      try {
                        const skills = JSON.parse(e.target.value);
                        setFormData({ ...formData, skills: Array.isArray(skills) ? skills : [] });
                      } catch {
                        // Invalid JSON, keep current value
                      }
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={running === 'create' || running === 'edit'}
                >
                  {running === 'create' || running === 'edit' ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}