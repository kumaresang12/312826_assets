import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_MEMBER_ROLE_OPTIONS, TRAINING_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const [items, setItems] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer' });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [submitting, setSubmitting] = useState(false);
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
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_team_member(form);
      setShowModal(false);
      setForm({ name: '', email: '', role: 'developer' });
      setToast('Team member added');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_team_member(editItem.id, editForm);
      setEditItem(null);
      setEditForm({});
      setToast('Team member updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TeamMemberResponse) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(item.id);
      setToast('Team member removed');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      email: item.email,
      role: item.role,
      java_experience_years: item.java_experience_years || undefined,
      python_experience_years: item.python_experience_years,
      training_status: item.training_status,
      training_progress: item.training_progress,
      modules_completed: item.modules_completed
    });
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'java_experience_years', header: 'Java Exp', render: (v) => v !== null ? `${v} yrs` : '-' },
    { key: 'python_experience_years', header: 'Python Exp', render: (v) => `${v} yrs` },
    { key: 'training_status', header: 'Training', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'training_progress', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }}></div>
        </div>
        <span>{v}%</span>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Team Member</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name or email..."
            defaultValue={filters.search || ''}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-input"
            value={filters.role || ''}
            onChange={(e) => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}
          >
            <option value="">All Roles</option>
            {TEAM_MEMBER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
          <select
            className="filter-input"
            value={filters.training_status || ''}
            onChange={(e) => setFilters(f => ({ ...f, training_status: e.target.value as TeamMemberListParams['training_status'] || undefined, page: 1 }))}
          >
            <option value="">All Training Status</option>
            {TRAINING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p style={{ color: 'var(--status-rolled-back)' }}>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>✏️</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="page-info">Page {page} of {totalPages} ({total} members)</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>
                  {TEAM_MEMBER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Java Experience (years)</label>
                  <input type="number" className="form-input" value={form.java_experience_years || ''} onChange={(e) => setForm(f => ({ ...f, java_experience_years: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Python Experience (years)</label>
                  <input type="number" className="form-input" value={form.python_experience_years || ''} onChange={(e) => setForm(f => ({ ...f, python_experience_years: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.email}>
                {submitting ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>
                  {TEAM_MEMBER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Java Experience (years)</label>
                  <input type="number" className="form-input" value={editForm.java_experience_years ?? ''} onChange={(e) => setEditForm(f => ({ ...f, java_experience_years: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Python Experience (years)</label>
                  <input type="number" className="form-input" value={editForm.python_experience_years ?? ''} onChange={(e) => setEditForm(f => ({ ...f, python_experience_years: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Training Status</label>
                <select className="form-select" value={editForm.training_status || ''} onChange={(e) => setEditForm(f => ({ ...f, training_status: e.target.value as TeamMemberUpdate['training_status'] }))}>
                  {TRAINING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Training Progress: {editForm.training_progress}%</label>
                <input type="range" min="0" max="100" value={editForm.training_progress || 0} onChange={(e) => setEditForm(f => ({ ...f, training_progress: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Modules Completed</label>
                <input type="number" className="form-input" value={editForm.modules_completed ?? ''} onChange={(e) => setEditForm(f => ({ ...f, modules_completed: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}