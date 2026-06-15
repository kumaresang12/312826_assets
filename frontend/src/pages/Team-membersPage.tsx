import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member, get_team_member, list_components } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberListParams, ComponentResponse } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [detailItem, setDetailItem] = useState<TeamMemberResponse | null>(null);
  const [assignedComponents, setAssignedComponents] = useState<ComponentResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<TeamMemberCreateRequest>({ name: '', email: '', role: 'developer' });
  const loadData = async () => {
    setLoading(true);
    try {
      const members = await list_team_members(filters);
      setItems(members.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDetail = async (memberId: string) => {
    try {
      const [member, comps] = await Promise.all([get_team_member(memberId), list_components()]);
      setDetailItem(member);
      setAssignedComponents(comps.items.filter(c => c.assigned_to_id === memberId));
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) loadDetail(id); else setDetailItem(null); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters({ ...filters, search: value || undefined }), 300));
  };
  const handleCreate = async () => {
    try {
      const skillsArray = form.skills && typeof form.skills === 'string' ? (form.skills as string).split(',').map(s => s.trim()).filter(Boolean) : form.skills;
      await create_team_member({ ...form, skills: skillsArray });
      setShowModal(false);
      setForm({ name: '', email: '', role: 'developer' });
      loadData();
      setToast('Team member added');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const skillsArray = form.skills && typeof form.skills === 'string' ? (form.skills as string).split(',').map(s => s.trim()).filter(Boolean) : form.skills;
      const updateData: TeamMemberUpdateRequest = { name: form.name, email: form.email, role: form.role, avatar_url: form.avatar_url, skills: skillsArray, availability_hours_per_week: form.availability_hours_per_week };
      await update_team_member(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      if (id) loadDetail(id);
      setToast('Team member updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: TeamMemberResponse) => {
    if (!window.confirm(`Remove "${item.name}" from team?`)) return;
    try { await delete_team_member(item.id); loadData(); setToast('Team member removed'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: TeamMemberResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, avatar_url: item.avatar_url || '', skills: item.skills, availability_hours_per_week: item.availability_hours_per_week || undefined });
    setShowModal(true);
  };
  const getRolePill = (r: string) => {
    const colors: Record<string, string> = { migration_director: 'pill-red', react_lead: 'pill-blue', qa_lead: 'pill-green', devops_lead: 'pill-orange', security_lead: 'pill-yellow', developer: 'pill-slate', tester: 'pill-gray' };
    return <span className={`pill ${colors[r]}`}>{r.replace('_', ' ')}</span>;
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: v => <strong>{String(v)}</strong> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => getRolePill(String(v)) },
    { key: 'assigned_components_count', header: 'Assignments', render: v => String(v) },
    { key: 'availability_hours_per_week', header: 'Availability', render: v => v ? `${Number(v)}h/wk` : '-' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Name <span className="required">*</span></label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email <span className="required">*</span></label>
            <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Role <span className="required">*</span></label>
              <select className="select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Availability (h/week)</label>
              <input type="number" className="input" min={0} max={60} value={form.availability_hours_per_week || ''} onChange={e => setForm({ ...form, availability_hours_per_week: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Skills (comma-separated)</label>
            <input className="input" placeholder="React, TypeScript, Testing" value={Array.isArray(form.skills) ? form.skills.join(', ') : form.skills || ''} onChange={e => setForm({ ...form, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
          </div>
          <div className="form-group">
            <label className="form-label">Avatar URL</label>
            <input className="input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Add'}</button>
        </div>
      </div>
    </div>
  );
  if (detailItem) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/team')}>← Back</button>
            <h1 className="page-title">{detailItem.name}</h1>
            {getRolePill(detailItem.role)}
            <span className={`pill ${detailItem.is_active ? 'pill-green' : 'pill-gray'}`}>{detailItem.is_active ? 'Active' : 'Inactive'}</span>
          </div>
          <button className="btn btn-secondary" onClick={() => { setEditItem(detailItem); setForm({ name: detailItem.name, email: detailItem.email, role: detailItem.role }); setShowModal(true); }}>Edit</button>
        </div>
        <div className="detail-grid" style={{ marginBottom: '24px' }}>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{detailItem.email}</div></div>
          <div className="detail-item"><div className="detail-label">Availability</div><div className="detail-value">{detailItem.availability_hours_per_week ? `${detailItem.availability_hours_per_week}h/week` : 'Not set'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned Components</div><div className="detail-value">{detailItem.assigned_components_count}</div></div>
          {detailItem.skills.length > 0 && <div className="detail-item"><div className="detail-label">Skills</div><div className="detail-value">{detailItem.skills.map(s => <span key={s} className="pill pill-blue" style={{ marginRight: '4px' }}>{s}</span>)}</div></div>}
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Assigned Components ({assignedComponents.length})</h3></div>
          <div className="card-body">
            {assignedComponents.length === 0 ? <div className="empty-state"><div className="empty-state-text">No components assigned</div></div> : (
              <div className="table-container">
                <table>
                  <thead><tr><th>Name</th><th>Module</th><th>Status</th><th>Wave</th></tr></thead>
                  <tbody>
                    {assignedComponents.map(c => (
                      <tr key={c.id} onClick={() => navigate(`/components/${c.id}`)}>
                        <td>{c.name}</td>
                        <td>{c.module}</td>
                        <td><span className={`pill ${c.status === 'migrated' || c.status === 'validated' ? 'pill-green' : c.status === 'in_progress' ? 'pill-blue' : 'pill-gray'}`}>{c.status}</span></td>
                        <td>{c.wave_name || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        {showModal && renderModal()}
        {toast && <div className="toast success">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', email: '', role: 'developer' }); setShowModal(true); }}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search members..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as TeamMemberListParams['role'] || undefined })}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => navigate(`/team/${row.id}`)} loading={loading} emptyMessage="No team members found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}