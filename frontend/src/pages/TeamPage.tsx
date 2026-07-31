import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: searchParams.get('search') || '',
    role: (searchParams.get('role') as TeamRole) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'mid_dev',
    react_proficiency: 0,
    training_hours_completed: 0,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_team_members(filters);
      setMembers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
      setSearchParams((p) => { value ? p.set('search', value) : p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof TeamMemberListParams, value: string) => {
    const val = value || undefined;
    setFilters((f) => ({ ...f, [key]: val, page: 1 }));
    setSearchParams((p) => { val ? p.set(key, val) : p.delete(key); return p; });
  };
  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'mid_dev', react_proficiency: 0, training_hours_completed: 0, is_active: true });
    setModalOpen(true);
  };
  const openEditModal = (item: TeamMember) => {
    setEditItem(item);
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      react_proficiency: item.react_proficiency,
      training_hours_completed: item.training_hours_completed,
      is_active: item.is_active,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setMembers((c) => c.map((x) => (x.id === updated.id ? updated : x)));
        showToast('Team member updated', 'success');
      } else {
        const created = await create_team_member(form);
        setMembers((c) => [created, ...c]);
        showToast('Team member created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers((c) => c.filter((x) => x.id !== id));
      showToast('Team member deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    {
      key: 'react_proficiency', header: 'React Proficiency', render: (v) => (
        <div>
          <div className="progress-text">{v}%</div>
          <div className="progress-bar" style={{ width: '80px' }}>
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
        </div>
      )
    },
    { key: 'training_hours_completed', header: 'Training Hours', render: (v) => `${v}h` },
    { key: 'components_migrated', header: 'Migrated' },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill pill-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => handleFilterChange('role', e.target.value)}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading team members...</div>
      ) : (
        <>
          <DataTable data={members} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamRole })}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">React Proficiency (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.react_proficiency} onChange={(e) => setForm({ ...form, react_proficiency: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Training Hours</label>
                  <input type="number" className="form-input" min={0} value={form.training_hours_completed} onChange={(e) => setForm({ ...form, training_hours_completed: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-checkbox-group">
                  <input type="checkbox" className="form-checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}