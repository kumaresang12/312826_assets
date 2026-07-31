import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const [items, setItems] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: '', role: undefined, is_active: undefined, sort_by: 'name', order: 'asc', page: 1, page_size: 20
  });
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '', email: '', role: 'developer', react_proficiency: 3, angular_proficiency: 3, is_active: true
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleFilter = (key: keyof TeamMemberListParams, value: string) => {
    let val: string | boolean | undefined = value || undefined;
    if (key === 'is_active' && value) val = value === 'true';
    setFilters(f => ({ ...f, [key]: val, page: 1 }));
  };

  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as TeamMemberListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer', react_proficiency: 3, angular_proficiency: 3, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (item: TeamMember) => {
    setEditItem(item);
    setForm({
      name: item.name, email: item.email, role: item.role,
      react_proficiency: item.react_proficiency, angular_proficiency: item.angular_proficiency, is_active: item.is_active
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Team member updated', 'success');
      } else {
        const created = await create_team_member(form);
        setItems([created, ...items]);
        showToast('Team member created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Team member deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const toggleActive = async (item: TeamMember) => {
    try {
      const updated = await update_team_member(item.id, { is_active: !item.is_active });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const roleColor = (r: Role) => {
    const map: Record<Role, string> = { developer: 'blue', lead: 'purple', architect: 'indigo', qa: 'green' };
    return map[r];
  };

  const renderProficiency = (level: number) => (
    <div className="proficiency">
      {[1,2,3,4,5].map(i => <div key={i} className={`proficiency-dot ${i <= level ? 'filled' : ''}`} />)}
    </div>
  );

  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill pill-${roleColor(v as Role)}`}>{String(v)}</span> },
    { key: 'react_proficiency', header: 'React', render: v => renderProficiency(v as number) },
    { key: 'angular_proficiency', header: 'Angular', render: v => renderProficiency(v as number) },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <div className={`toggle ${v ? 'active' : ''}`} onClick={() => toggleActive(row)} />
    )},
    { key: 'components_completed', header: 'Completed' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" value={filters.role || ''} onChange={e => handleFilter('role', e.target.value)}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => handleFilter('is_active', e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div></div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > totalPages) return null;
                return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
              })}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Member' : 'Add Member'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">React Proficiency <span className="required">*</span></label>
                <select className="form-select" value={form.react_proficiency} onChange={e => setForm({ ...form, react_proficiency: Number(e.target.value) })}>
                  {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Proficiency <span className="required">*</span></label>
                <select className="form-select" value={form.angular_proficiency} onChange={e => setForm({ ...form, angular_proficiency: Number(e.target.value) })}>
                  {[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Active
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
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}