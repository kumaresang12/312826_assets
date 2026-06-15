import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role, ProficiencyLevel } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_LEVEL_OPTIONS } from '../types';

const rolePillClass: Record<Role, string> = { developer: 'pill-blue', qa_engineer: 'pill-purple', tech_lead: 'pill-orange', project_manager: 'pill-green' };
const proficiencyPillClass: Record<ProficiencyLevel, string> = { beginner: 'pill-gray', foundational: 'pill-blue', intermediate: 'pill-yellow', advanced: 'pill-green' };

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer' });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [specInput, setSpecInput] = useState('');
  const [trainingFilter, setTrainingFilter] = useState<string>('');

  const load = async (p: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(p);
      setData(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer', proficiency_level: 'beginner', training_completed: false, specializations: [] });
    setSpecInput('');
    setModalOpen(true);
  };

  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, proficiency_level: item.proficiency_level, training_completed: item.training_completed, specializations: item.specializations });
    setSpecInput('');
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) await update_team_member(editItem.id, form as TeamMemberUpdate);
      else await create_team_member(form);
      setModalOpen(false);
      load(filters);
      setToast({ msg: editItem ? 'Member updated' : 'Member created', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      load(filters);
      setToast({ msg: 'Member removed', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };

  const handleTrainingToggle = async (item: TeamMemberResponse) => {
    try {
      await update_team_member(item.id, { training_completed: !item.training_completed });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };

  const addSpec = () => {
    if (specInput.trim() && !form.specializations?.includes(specInput.trim())) {
      setForm({ ...form, specializations: [...(form.specializations || []), specInput.trim()] });
      setSpecInput('');
    }
  };

  const removeSpec = (spec: string) => {
    setForm({ ...form, specializations: (form.specializations || []).filter(s => s !== spec) });
  };

  const filteredData = trainingFilter === '' ? data : data.filter(item => {
    if (trainingFilter === 'true') return item.training_completed === true;
    if (trainingFilter === 'false') return item.training_completed === false;
    return true;
  });

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${rolePillClass[v as Role]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'proficiency_level', header: 'Proficiency', render: (v) => v ? <span className={`pill ${proficiencyPillClass[v as ProficiencyLevel]}`}>{String(v)}</span> : '-' },
    { key: 'training_completed', header: 'Training', render: (v, row) => (
      <button className={`btn-sm ${v ? 'btn-success' : 'btn-secondary'}`} onClick={() => handleTrainingToggle(row)}>
        {v ? '✓ Completed' : 'Mark Complete'}
      </button>
    )},
    { key: 'specializations', header: 'Specializations', render: (v) => Array.isArray(v) && v.length > 0 ? v.join(', ') : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn-icon" onClick={() => navigate(`/team/${row.id}`)} title="View">👁</button>
        <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon btn-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
      </div>
    )}
  ];

  const totalPages = Math.ceil(total / (filters.page_size || 20));

  return (
    <div className="page">
      <div className="page-header">
        <h1>Team Members</h1>
        <button className="btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" placeholder="Search by name or email..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} className="search-input" />
        <select value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as Role || undefined, page: 1 })}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select value={filters.proficiency_level || ''} onChange={e => setFilters({ ...filters, proficiency_level: e.target.value as ProficiencyLevel || undefined, page: 1 })}>
          <option value="">All Proficiency</option>
          {PROFICIENCY_LEVEL_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={trainingFilter} onChange={e => setTrainingFilter(e.target.value)}>
          <option value="">All Training Status</option>
          <option value="true">Completed</option>
          <option value="false">Not Completed</option>
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : filteredData.length === 0 ? <div className="empty-state">No team members found.</div> : (
        <>
          <DataTable<TeamMemberResponse> data={filteredData} columns={columns} />
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Member' : 'Add Member'}</h2>
            <div className="form-group">
              <label>Name *</label>
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Role *</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Proficiency Level</label>
              <select value={form.proficiency_level || ''} onChange={e => setForm({ ...form, proficiency_level: e.target.value as ProficiencyLevel || undefined })}>
                <option value="">Select...</option>
                {PROFICIENCY_LEVEL_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>
                <input type="checkbox" checked={form.training_completed || false} onChange={e => setForm({ ...form, training_completed: e.target.checked })} />
                Training Completed
              </label>
            </div>
            <div className="form-group">
              <label>Specializations</label>
              <div className="tags-input">
                {(form.specializations || []).map(s => (
                  <span key={s} className="tag">{s} <button type="button" onClick={() => removeSpec(s)}>×</button></span>
                ))}
                <input type="text" value={specInput} onChange={e => setSpecInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSpec(); } }} placeholder="Add specialization..." />
                <button type="button" className="btn-sm" onClick={addSpec}>Add</button>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}