import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const rolePillClass = (r: string) => {
  const map: Record<string, string> = { tech_lead: 'pill-purple', senior_engineer: 'pill-blue', engineer: 'pill-cyan', qa_engineer: 'pill-green', devops: 'pill-orange', consultant: 'pill-gray' };
  return map[r] || 'pill-gray';
};
export default function TeamMembersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: searchParams.get('search') || '',
    role: (searchParams.get('role') as TeamMemberListParams['role']) || undefined,
    is_active: searchParams.get('is_active') ? searchParams.get('is_active') === 'true' : undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'engineer' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadMembers = async (params: TeamMemberListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_team_members(params);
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
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof TeamMemberListParams, value: string) => {
    let parsedValue: string | boolean | undefined = value || undefined;
    if (key === 'is_active' && value !== '') {
      parsedValue = value === 'true';
    }
    setFilters((f) => ({ ...f, [key]: parsedValue, page: 1 }));
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };
  const openCreateModal = () => {
    setEditingMember(null);
    setForm({ name: '', email: '', role: 'engineer', is_active: true, training_completed: false });
    setShowModal(true);
  };
  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      training_completed: member.training_completed,
      training_week: member.training_week,
      is_active: member.is_active,
      notes: member.notes,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingMember) {
        const updated = await update_team_member(editingMember.id, form as TeamMemberUpdate);
        setMembers((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Team member updated successfully');
      } else {
        const created = await create_team_member(form);
        setMembers((m) => [created, ...m]);
        setToast('Team member created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (member: TeamMemberResponse) => {
    if (!window.confirm(`Delete team member "${member.name}"?`)) return;
    try {
      await delete_team_member(member.id);
      setMembers((m) => m.filter((x) => x.id !== member.id));
      setToast('Team member deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleTraining = async (member: TeamMemberResponse) => {
    try {
      const updated = await update_team_member(member.id, { training_completed: !member.training_completed });
      setMembers((m) => m.map((x) => (x.id === updated.id ? updated : x)));
      setToast('Training status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${rolePillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'training_completed', header: 'Trained', render: (v, row) => (
      <span onClick={(e) => { e.stopPropagation(); handleToggleTraining(row); }} style={{ cursor: 'pointer' }}>
        {v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}
      </span>
    )},
    { key: 'training_week', header: 'Training Week', render: (v) => v != null ? `Week ${v} of 12` : '-' },
    { key: 'is_active', header: 'Active', render: (v) => v ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Team Member</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search by name or email..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select value={filters.role || ''} onChange={(e) => handleFilterChange('role', e.target.value)}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilterChange('is_active', e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading team members...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <p>No team members found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add First Team Member</button>
          </div>
        ) : (
          <>
            <DataTable
              data={members}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingMember ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Role *</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberCreate['role'] })}>
                  {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group checkbox-group">
                <input type="checkbox" id="training_completed" checked={form.training_completed || false} onChange={(e) => setForm({ ...form, training_completed: e.target.checked })} />
                <label htmlFor="training_completed">Training Completed</label>
              </div>
              <div className="form-group">
                <label>Training Week (0-12)</label>
                <input type="number" min="0" max="12" value={form.training_week || ''} onChange={(e) => setForm({ ...form, training_week: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group checkbox-group">
                <input type="checkbox" id="is_active" checked={form.is_active !== false} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                <label htmlFor="is_active">Active</label>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingMember ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}