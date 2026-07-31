import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role, CertificationStatus } from '../types';
import { ROLE_OPTIONS, CERTIFICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const certPillClass = (s: CertificationStatus) => {
  switch (s) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-yellow';
    case 'certified': return 'pill-green';
  }
};

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    certification_status: (searchParams.get('certification_status') as CertificationStatus) || undefined
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '', email: '', role: 'engineer', certification_status: 'not_started', availability_hours_per_week: 40, is_active: true
  });

  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setItems(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'engineer', certification_status: 'not_started', availability_hours_per_week: 40, is_active: true });
    setModalOpen(true);
  };

  const openEdit = (item: TeamMember) => {
    setEditItem(item);
    setForm({
      name: item.name, email: item.email, role: item.role,
      certification_status: item.certification_status, skills: item.skills,
      availability_hours_per_week: item.availability_hours_per_week, is_active: item.is_active
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Team member updated');
      } else {
        const created = await create_team_member(form);
        setItems([created, ...items]);
        setToast('Team member added');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Team member removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleToggleActive = async (item: TeamMember) => {
    try {
      const updated = await update_team_member(item.id, { is_active: !item.is_active });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'certification_status', header: 'Certification', render: (_, row) => <span className={`pill ${certPillClass(row.certification_status)}`}>{row.certification_status.replace('_', ' ')}</span> },
    { key: 'availability_hours_per_week', header: 'Hrs/Week' },
    {
      key: 'is_active', header: 'Active', render: (_, row) => (
        <button className={`active-badge ${row.is_active ? 'active' : 'inactive'}`} onClick={e => { e.stopPropagation(); handleToggleActive(row); }}>
          {row.is_active ? '✓' : '✕'}
        </button>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div style={{ display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as Role || undefined }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.certification_status || ''} onChange={e => setFilters(f => ({ ...f, certification_status: e.target.value as CertificationStatus || undefined }))}>
          <option value="">All Certifications</option>
          {CERTIFICATION_STATUS_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={row => navigate(`/team/${row.id}`)} />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Team Member' : 'Add Team Member'}</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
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
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Certification Status <span className="required">*</span></label>
                <select className="form-select" value={form.certification_status} onChange={e => setForm({ ...form, certification_status: e.target.value as CertificationStatus })}>
                  {CERTIFICATION_STATUS_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <input className="form-input" value={form.skills || ''} onChange={e => setForm({ ...form, skills: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Availability (hrs/week) <span className="required">*</span></label>
                <input className="form-input" type="number" min="0" max="50" value={form.availability_hours_per_week} onChange={e => setForm({ ...form, availability_hours_per_week: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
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
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}