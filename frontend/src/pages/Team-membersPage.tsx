import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, is_active: undefined, page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMemberResponse | null>(null);
  const [createForm, setCreateForm] = useState<TeamMemberCreate>({ full_name: '', email: '', role: 'sales_rep', is_active: true });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadMembers = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadMembers(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300));
  };
  const handleFilterChange = (key: keyof TeamMemberListParams, value: string | boolean | undefined) => {
    let parsedValue: string | boolean | undefined = value;
    if (key === 'is_active' && typeof value === 'string') {
      if (value === 'true') parsedValue = true;
      else if (value === 'false') parsedValue = false;
      else parsedValue = undefined;
    }
    setFilters((prev) => ({ ...prev, [key]: parsedValue, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_team_member(createForm);
      setToast({ message: 'Team member created', type: 'success' });
      setCreateModalOpen(false);
      setCreateForm({ full_name: '', email: '', role: 'sales_rep', is_active: true });
      loadMembers(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setSelectedMember(member);
    setEditForm({ full_name: member.full_name, email: member.email, role: member.role, is_active: member.is_active });
    setEditModalOpen(true);
  };
  const handleUpdate = async () => {
    if (!selectedMember) return;
    setSaving(true);
    try {
      await update_team_member(selectedMember.id, editForm);
      setToast({ message: 'Team member updated', type: 'success' });
      setEditModalOpen(false);
      loadMembers(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast({ message: 'Team member deleted', type: 'success' });
      loadMembers(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'full_name', header: 'Full Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${v === 'manager' ? 'pill-purple' : 'pill-blue'}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'active_leads_count', header: 'Active Leads', render: (v, row) => (
      <span style={{ color: row.has_high_workload ? 'var(--danger)' : 'inherit' }}>
        {row.has_high_workload && '⚠️ '}{v}
      </span>
    )},
    { key: 'is_active', header: 'Status', render: (v) => (
      <span><span className={`status-dot ${v ? 'status-dot-green' : 'status-dot-gray'}`} />{v ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members ({total})</h1>
        <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search members..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={(e) => handleFilterChange('role', e.target.value as TeamRole | undefined)}>
            <option value="">All</option>
            {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {loading ? (
        <div className="card">Loading team members...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={members} columns={columns} keyField="id" />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next →</button>
          </div>
        </>
      )}
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Team Member</span>
              <button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={createForm.full_name} onChange={(e) => setCreateForm((p) => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={createForm.role} onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value as TeamRole }))}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={createForm.is_active} onChange={(e) => setCreateForm((p) => ({ ...p, is_active: e.target.checked }))} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.full_name || !createForm.email || saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Team Member</span>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value as TeamRole }))}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={(e) => setEditForm((p) => ({ ...p, is_active: e.target.checked }))} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}