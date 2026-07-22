import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_workspaces, get_workspace_members } from '../api-client';
import type { WorkspaceResponse, WorkspaceMemberResponse } from '../types';

export default function MembersPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceResponse[]>([]);
  const [allMembers, setAllMembers] = useState<(WorkspaceMemberResponse & { workspace_name: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedWorkspace, setSelectedWorkspace] = useState('');

  const loadWorkspacesAndMembers = async () => {
    try {
      setLoading(true);
      const workspaceResponse = await get_workspaces();
      setWorkspaces(workspaceResponse.items);
      
      // Load all members from all workspaces
      const allMembersData: (WorkspaceMemberResponse & { workspace_name: string })[] = [];
      for (const workspace of workspaceResponse.items) {
        try {
          const memberResponse = await get_workspace_members(workspace.id);
          const membersWithWorkspace = memberResponse.items.map(member => ({
            ...member,
            workspace_name: workspace.name
          }));
          allMembersData.push(...membersWithWorkspace);
        } catch (error) {
          // Skip workspaces that fail to load members
          console.warn(`Failed to load members for workspace ${workspace.name}`);
        }
      }
      setAllMembers(allMembersData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspacesAndMembers();
  }, []);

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

  const filteredMembers = selectedWorkspace 
    ? allMembers.filter(member => member.workspace_id === selectedWorkspace)
    : allMembers;

  const columns: Column<WorkspaceMemberResponse & { workspace_name: string }>[] = [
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
      key: 'workspace_name',
      header: 'Workspace'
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
    },
    {
      key: 'user',
      header: 'Last Active',
      render: () => 'Today' // Placeholder since API doesn't provide this
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Members</h1>
      </div>

      <div className="filters">
        <h3>Filters</h3>
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Workspace</label>
            <select
              className="form-control form-select"
              value={selectedWorkspace}
              onChange={(e) => setSelectedWorkspace(e.target.value)}
            >
              <option value="">All Workspaces</option>
              {workspaces.map(workspace => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                {filteredMembers.length}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Total Members</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success-color)' }}>
                {filteredMembers.filter(m => m.role === 'admin').length}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Admins</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--warning-color)' }}>
                {filteredMembers.filter(m => m.role === 'manager').length}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Managers</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--secondary-color)' }}>
                {filteredMembers.filter(m => m.role === 'user').length}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Users</div>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredMembers}
        columns={columns}
        loading={loading}
        emptyMessage="No members found"
      />

      {toast && (
        <div className="toast toast-error">
          {toast}
        </div>
      )}
    </div>
  );
}