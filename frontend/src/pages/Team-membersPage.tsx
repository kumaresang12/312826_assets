import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_team_members, get_team_member, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<TeamMember | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await get_team_members({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_team_member(itemId);
      setDetail(data);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (id) { loadDetail(id); } else { setDetail(null); } }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_team_member(form);
      showToast('success', 'Team member added');
      setModalOpen(false);
      setForm({ name: '', email: '', role: 'developer' });
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_team_member(editItem.id, form);
      showToast('success', 'Team member updated');
      setModalOpen(false);
      setEditItem(null);
      loadData();
      if (id === editItem.id) loadDetail(id);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TeamMember) => {
    if (!window.confirm(`Remove "${item.name}"?`)) return;
    try {
      await delete_team_member(item.id);
      showToast('success', 'Team member removed');
      loadData();
      if (id === item.id) navigate('/team');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer', proficiency_level: 'foundational' });
    setModalOpen(true);
  };
  const openEdit = (item: TeamMember) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, proficiency_level: item.proficiency_level, notes: item.notes });
    setModalOpen(true);
  };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'proficiency_level', header: 'Proficiency', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'tests_migrated', header: 'Migrated', render: (v) => <span style={{ fontWeight: 600 }}>{String(v)}</span> },
    { key: 'defects_resolved', header: 'Resolved', render: (v) => <span style={{ fontWeight: 600 }}>{String(v)}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/team/${row.id}`)} title="View">👁</button>
          <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑</button>
        </div>
      )
    },
  ];
  if (id && detail) {
    return (
      <div className="detail-page">
        {detailLoading ? <div className="loading-skeleton" style={{ height: '400px' }} /> : (
          <>
            <div className="detail-header">
              <div>
                <div className="detail-title">{detail.name}</div>
                <div className="detail-meta">
                  <span style={{ textTransform: 'capitalize' }}>{detail.role.replace('_', ' ')}</span>
                  <span className={`pill pill-${detail.proficiency_level}`}>{detail.proficiency_level}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => navigate('/team')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEdit(detail)}>Edit</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Contact</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Email</label><div className="detail-item-value">{detail.email}</div></div>
                    <div className="detail-item"><label>Joined</label><div className="detail-item-value">{new Date(detail.created_at).toLocaleDateString()}</div></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Performance</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Tests Migrated</label><div className="detail-item-value" style={{ fontSize: '24px', fontWeight: 700 }}>{detail.tests_migrated}</div></div>
                    <div className="detail-item"><label>Defects Resolved</label><div className="detail-item-value" style={{ fontSize: '24px', fontWeight: 700 }}>{detail.defects_resolved}</div></div>
                    <div className="detail-item"><label>Training Sessions</label><div className="detail-item-value" style={{ fontSize: '24px', fontWeight: 700 }}>{detail.training_sessions_completed}</div></div>
                  </div>
                </div>
                {detail.notes && (
                  <div className="detail-section">
                    <div className="detail-section-title">Notes</div>
                    <div className="detail-content">{detail.notes}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Team Member</h3>
                <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Name <span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Role <span className="required">*</span></label>
                    <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                      {ROLE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Proficiency</label>
                    <select className="form-select" value={form.proficiency_level || 'foundational'} onChange={e => setForm({ ...form, proficiency_level: e.target.value as typeof form.proficiency_level })}>
                      {PROFICIENCY_LEVEL_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-subtitle">{total} team members</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="form-select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as typeof filters.role || undefined })}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Proficiency</label>
          <select className="form-select" value={filters.proficiency_level || ''} onChange={e => setFilters({ ...filters, proficiency_level: e.target.value as typeof filters.proficiency_level || undefined })}>
            <option value="">All</option>
            {PROFICIENCY_LEVEL_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({})}>Clear</button>
        </div>
      </div>
      <DataTable data={items} columns={columns} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>Prev</button>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                    {ROLE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Proficiency</label>
                  <select className="form-select" value={form.proficiency_level || 'foundational'} onChange={e => setForm({ ...form, proficiency_level: e.target.value as typeof form.proficiency_level })}>
                    {PROFICIENCY_LEVEL_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}