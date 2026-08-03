import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';

export default function TeamMembersPage() {
  const [searchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>(() => {
    const isActive = searchParams.get('is_active');
    return isActive ? { is_active: isActive === 'true' } : {};
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editMember, setEditMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_dev', is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadMembers = async (p: TeamMemberListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_team_members({ ...p, page: pg, page_size: 20 });
      setMembers(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_team_member(form);
      setToast('Team member added');
      setModalOpen(false);
      setForm({ name: '', email: '', role: 'mid_dev', is_active: true });
      loadMembers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editMember) return;
    setSubmitting(true);
    try {
      const updateData: TeamMemberUpdate = {
        name: form.name,
        email: form.email,
        role: form.role,
        skills: form.skills,
        is_active: form.is_active,
      };
      await update_team_member(editMember.id, updateData);
      setToast('Team member updated');
      setEditMember(null);
      setModalOpen(false);
      loadMembers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member removed');
      loadMembers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const toggleActive = async (member: TeamMemberResponse) => {
    try {
      await update_team_member(member.id, { is_active: !member.is_active });
      loadMembers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreate = () => {
    setEditMember(null);
    setForm({ name: '', email: '', role: 'mid_dev', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (member: TeamMemberResponse) => {
    setEditMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      skills: member.skills,
      is_active: member.is_active,
    });
    setModalOpen(true);
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-role-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'skills', header: 'Skills', render: (v) => v || '-' },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <button className={`pill ${v ? 'pill-active' : 'pill-inactive'}`} onClick={() => toggleActive(row)} style={{ cursor: 'pointer', border: 'none' }}>
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'assigned_tasks_count', header: 'Tasks' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search members..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => { setFilters((f) => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined })); setPage(1); }}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => { setFilters((f) => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {loading ? <div className="loading">Loading team members...</div> : (
        <DataTable<TeamMemberResponse>
          data={members}
          columns={columns}
          keyField="id"
          actions={(row) => (
            <>
              <button className="btn btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
      )}
      <div className="pagination">
        <span className="pagination-info">Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editMember ? 'Edit Member' : 'Add Member'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberCreate['role'] })}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <input className="form-input" value={form.skills || ''} onChange={(e) => setForm({ ...form, skills: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.name || !form.email} onClick={editMember ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : (editMember ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}