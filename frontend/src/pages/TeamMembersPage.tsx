import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: '',
    role: undefined,
    skill_level: undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'mid_engineer',
    skill_level: 'learning_react',
    allocation_percent: 40,
    pair_programming_hours_week: 6,
    training_completed: false,
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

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

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    setFilters((f) => ({
      ...f,
      sort_by: key,
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };

  const openCreateModal = () => {
    setEditingMember(null);
    setForm({
      name: '',
      email: '',
      role: 'mid_engineer',
      skill_level: 'learning_react',
      allocation_percent: 40,
      pair_programming_hours_week: 6,
      training_completed: false,
    });
    setShowModal(true);
  };

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      skill_level: member.skill_level,
      allocation_percent: member.allocation_percent,
      pair_programming_hours_week: member.pair_programming_hours_week,
      training_completed: member.training_completed,
      notes: member.notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMember) {
        const updated = await update_team_member(editingMember.id, form as TeamMemberUpdate);
        setMembers((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Team member updated');
      } else {
        const created = await create_team_member(form);
        setMembers((m) => [...m, created]);
        setToast('Team member created');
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

  const getRolePillClass = (role: string) => {
    const map: Record<string, string> = {
      architect: 'pill-purple',
      senior_engineer: 'pill-blue',
      mid_engineer: 'pill-teal',
      junior_engineer: 'pill-gray',
      qa_engineer: 'pill-indigo',
    };
    return map[role] || 'pill-gray';
  };

  const getSkillPillClass = (skill: string) => {
    const map: Record<string, string> = {
      angular_only: 'pill-orange',
      learning_react: 'pill-yellow',
      react_proficient: 'pill-blue',
      react_expert: 'pill-green',
    };
    return map[skill] || 'pill-gray';
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (v) => <span className={`pill ${getRolePillClass(String(v))}`}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'skill_level',
      header: 'Skill Level',
      render: (v) => <span className={`pill ${getSkillPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span>,
    },
    { key: 'allocation_percent', header: 'Allocation', render: (v) => `${v}%` },
    {
      key: 'training_completed',
      header: 'Trained',
      render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>,
    },
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name or email..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.role || ''}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}
        >
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>{r.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.skill_level || ''}
          onChange={(e) => setFilters((f) => ({ ...f, skill_level: e.target.value as TeamMemberListParams['skill_level'] || undefined, page: 1 }))}
        >
          <option value="">All Skill Levels</option>
          {SKILL_LEVEL_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading team members...</div>
      ) : members.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p className="empty-state-text">No team members found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add Member</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <DataTable<TeamMemberResponse>
            data={members}
            columns={columns}
            onRowClick={(row) => navigate(`/team/${row.id}`)}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingMember ? 'Edit Member' : 'Add Member'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberCreate['role'] })} required>
                    {TEAM_ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>{r.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skill Level <span className="required">*</span></label>
                  <select className="form-select" value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value as TeamMemberCreate['skill_level'] })} required>
                    {SKILL_LEVEL_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Allocation %</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.allocation_percent || 40} onChange={(e) => setForm({ ...form, allocation_percent: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Pair Programming Hours/Week</label>
                  <input type="number" className="form-input" min="0" max="40" step="0.5" value={form.pair_programming_hours_week || 6} onChange={(e) => setForm({ ...form, pair_programming_hours_week: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.training_completed || false} onChange={(e) => setForm({ ...form, training_completed: e.target.checked })} />
                    Training Completed
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingMember ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}