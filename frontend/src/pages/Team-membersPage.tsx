import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

const roleColors: Record<string, string> = { developer: 'pill-blue', tech_lead: 'pill-purple', qa_engineer: 'pill-teal', devops_engineer: 'pill-indigo' };
const proficiencyColors: Record<string, string> = { angular_only: 'pill-orange', learning_react: 'pill-yellow', react_proficient: 'pill-green', react_expert: 'pill-green' };

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: searchParams.get('search') || '',
    role: (searchParams.get('role') as TeamMemberListParams['role']) || undefined,
    proficiency: (searchParams.get('proficiency') as TeamMemberListParams['proficiency']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer' });
  const [saving, setSaving] = useState(false);
  const [proficiencyDropdown, setProficiencyDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_team_members(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300));
  };

  const handleCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer' });
    setModalOpen(true);
  };

  const handleEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, proficiency: item.proficiency, training_hours: item.training_hours });
    setModalOpen(true);
  };

  const handleDelete = async (item: TeamMemberResponse) => {
    if (!window.confirm(`Delete team member "${item.name}"?`)) return;
    try {
      await delete_team_member(item.id);
      setToast('Team member deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: TeamMemberUpdate = { ...form };
        await update_team_member(editItem.id, updateData);
        setToast('Team member updated');
      } else {
        await create_team_member(form);
        setToast('Team member created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleProficiencyChange = async (item: TeamMemberResponse, newProficiency: string) => {
    try {
      await update_team_member(item.id, { proficiency: newProficiency as TeamMemberUpdate['proficiency'] });
      setProficiencyDropdown(null);
      loadData(filters);
      setToast('Proficiency updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => <span className={`pill ${roleColors[row.role]}`}>{row.role.replace('_', ' ')}</span> },
    {
      key: 'proficiency',
      header: 'Proficiency',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill ${proficiencyColors[row.proficiency]}`} onClick={(e) => { e.stopPropagation(); setProficiencyDropdown(proficiencyDropdown === row.id ? null : row.id); }}>
            {row.proficiency.replace('_', ' ')}
          </span>
          {proficiencyDropdown === row.id && (
            <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
              {PROFICIENCY_OPTIONS.map((p) => (
                <div key={p} className="inline-dropdown-option" onClick={() => handleProficiencyChange(row, p)}>{p.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'training_hours', header: 'Training Hours', render: (v) => `${v}h` },
    { key: 'components_assigned', header: 'Assigned' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search members..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.proficiency || ''} onChange={(e) => setFilters((f) => ({ ...f, proficiency: e.target.value as TeamMemberListParams['proficiency'] || undefined, page: 1 }))}>
          <option value="">All Proficiencies</option>
          {PROFICIENCY_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="empty-state"><p>Error: {error}</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <p>No team members found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={handleCreate}>Add First Member</button>
          </div>
        ) : (
          <>
            <DataTable<TeamMemberResponse>
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); navigate(`/team/${row.id}`); }} title="View">👁</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>
                    {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Proficiency</label>
                  <select className="form-select" value={form.proficiency || 'angular_only'} onChange={(e) => setForm((f) => ({ ...f, proficiency: e.target.value as TeamMemberCreate['proficiency'] }))}>
                    {PROFICIENCY_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Training Hours</label>
                  <input type="number" className="form-input" min="0" value={form.training_hours ?? ''} onChange={(e) => setForm((f) => ({ ...f, training_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}