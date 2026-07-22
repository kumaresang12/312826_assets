import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_workspaces, create_workspace, get_workspace_members, add_workspace_member } from '../api-client';
import { ROLE_OPTIONS } from '../types';
import type { WorkspaceResponse, WorkspaceCreateRequest, WorkspaceMemberResponse, WorkspaceMemberCreateRequest } from '../types';

export default function WorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState<WorkspaceResponse | null>(null);
  const [members, setMembers] = useState<WorkspaceMemberResponse[]>([]);
  const [form, setForm] = useState<WorkspaceCreateRequest>({
    name: '',
    description: ''
  });
  const [memberForm, setMemberForm] = useState<WorkspaceMemberCreateRequest>({
    email: '',
    role: 'user'
  });

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      const response = await get_workspaces();
      setWorkspaces(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspaces();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_workspace(form);
      setToast('Workspace created successfully');
      setShowModal(false);
      resetForm();
      loadWorkspaces();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkspace) return;
    try {
      await add_workspace_member(selectedWorkspace.id, memberForm);
      setToast('Member added successfully');
      setShowMemberModal(false);
      resetMemberForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleViewMembers = async (workspace: WorkspaceResponse) => {
    try {
      setSelectedWorkspace(workspace);
      const response = await get_workspace_members(workspace.id);
      setMembers(response.items);
      setShowMembersModal(true);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: ''
    });
  };

  const resetMemberForm = () => {
    setMemberForm({
      email: '',
      role: 'user'
    });
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openAddMemberModal = (workspace: WorkspaceResponse) => {
    setSelectedWorkspace(workspace);
    resetMemberForm();
    setShowMemberModal(true);
  };

  const getRoleBadge = (role: string) => {
    const classes = {
      admin: 'badge-error',
      manager: 'badge-warning',
      user: 'badge-secondary'
    };
    return (
      <span className={`badge ${classes[role as keyof typeof classes] || 'badge-secondary'}`}>
        {role}
      </span>
    );
  };

  const workspaceColumns: Column<WorkspaceResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'description',
      header: 'Description',
      render: (value) => value || 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => handleViewMembers(row)}
          >
            View Members
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openAddMemberModal(row)}
          >
            Add Member
          </button>
        </div>
      )
    }
  ];

  const memberColumns: Column<WorkspaceMemberResponse>[] = [
    {
      key: 'user',
      header: 'Name',
      render: (_, row) => `${row.user.first_name} ${row.user.last_name}`
    },
    {
      key: 'user',
      header: 'Email',
      render: (_, row) => row.user.email
    },
    {
      key: 'role',
      header: 'Role',
      render: (value) => getRoleBadge(String(value))
    },
    {
      key: 'created_at',
      header: 'Joined',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workspaces</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Create Workspace
        </button>
      </div>

      <DataTable
        data={workspaces}
        columns={workspaceColumns}
        loading={loading}
        emptyMessage="No workspaces found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Workspace</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={255}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    maxLength={500}
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showMemberModal && selectedWorkspace && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add Member to {selectedWorkspace.name}</h3>
              <button className="modal-close" onClick={() => setShowMemberModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleAddMember}>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-control form-select"
                    value={memberForm.role}
                    onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as any })}
                    required
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>
                        {role.charAt(0).toUpperCase() + role.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowMemberModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Add Member
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showMembersModal && selectedWorkspace && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Members of {selectedWorkspace.name}</h3>
              <button className="modal-close" onClick={() => setShowMembersModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <DataTable
                data={members}
                columns={memberColumns}
                emptyMessage="No members found"
              />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}