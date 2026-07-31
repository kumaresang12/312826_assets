import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_developer' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (p: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(p);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'mid_developer', proficiency_score: 4.5, training_hours_completed: 0, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      proficiency_score: item.proficiency_score,
      training_hours_completed: item.training_hours_completed,
      is_active: item.is_active
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        await update_team_member(editItem.id, form as TeamMemberUpdate);
        setToast('Team member updated');
      } else {
        await create_team_member(form);
        setToast('Team member created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleToggleActive = async (item: TeamMemberResponse) => {
    try {
      await update_team_member(item.id, { is_active: !item.is_active });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getRolePillClass = (role: TeamRole) => {
    const map: Record<TeamRole, string> = {
      lead: 'pill-purple', senior_developer: 'pill-blue', mid_developer: 'pill-teal', qa_engineer: 'pill-green', devops: 'pill-orange'
    };
    return map[role];
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${getRolePillClass(v as TeamRole)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'proficiency_score', header: 'Proficiency', render: v => String(Number(v).toFixed(1)) },
    { key: 'training_hours_completed', header: 'Training Hours' },
    { key: 'assigned_components_count', header: 'Components' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={() => handleToggleActive(row)} />
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamRole || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <div className="actions">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/team/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamRole }))}>
                  {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Proficiency Score (1-10)</label>
                <input className="form-input" type="number" min={1} max={10} step={0.1} value={form.proficiency_score ?? 4.5} onChange={e => setForm(f => ({ ...f, proficiency_score: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Training Hours Completed</label>
                <input className="form-input" type="number" min={0} value={form.training_hours_completed ?? 0} onChange={e => setForm(f => ({ ...f, training_hours_completed: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}