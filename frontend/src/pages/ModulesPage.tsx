import { useState, useEffect } from 'react';
import { list_modules, create_module, update_module, delete_module, list_team_members } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, TeamMemberResponse, ModuleStatus, Phase } from '../types';
import { MODULE_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';
export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 'phase_1', status: 'not_started', progress: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadTeamMembers(); }, []);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadTeamMembers = async () => {
    try { const res = await list_team_members({ page_size: 100 }); setTeamMembers(res.items); } catch {}
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_modules(filters);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => { setFilters({ ...filters, search: value || undefined, page: 1 }); }, 300));
  };
  const handleCreate = async () => {
    try { await create_module(form); setShowModal(false); setForm({ name: '', phase: 'phase_1', status: 'not_started', progress: 0 }); loadData(); setToast('Module created'); } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    const data: ModuleUpdate = { name: form.name, description: form.description, phase: form.phase, status: form.status, progress: form.progress, assigned_to_id: form.assigned_to_id, target_date: form.target_date };
    try { await update_module(editing.id, data); setShowModal(false); setEditing(null); loadData(); setToast('Module updated'); } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try { await delete_module(id); loadData(); setToast('Module deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (m: ModuleResponse) => {
    setEditing(m);
    setForm({ name: m.name, description: m.description || '', phase: m.phase, status: m.status, progress: m.progress, assigned_to_id: m.assigned_to_id, target_date: m.target_date });
    setShowModal(true);
  };
  const openCreate = () => { setEditing(null); setForm({ name: '', phase: 'phase_1', status: 'not_started', progress: 0 }); setShowModal(true); };
  const getStatusPill = (s: ModuleStatus) => {
    const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-red' };
    return <span className={`pill ${map[s]}`}>{s.replace('_', ' ')}</span>;
  };
  const getPhasePill = (p: Phase) => {
    const labels: Record<Phase, string> = { phase_1: 'Phase 1', phase_2: 'Phase 2', phase_3: 'Phase 3', phase_4: 'Phase 4' };
    return <span className="pill pill-indigo">{labels[p]}</span>;
  };
  const getProgressBar = (p: number) => {
    let color = 'green';
    if (p <= 25) color = 'red';
    else if (p <= 50) color = 'orange';
    else if (p <= 75) color = 'yellow';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}><div className={`progress-fill ${color}`} style={{ width: `${p}%` }}></div></div>
        <span style={{ fontSize: '0.75rem' }}>{p}%</span>
      </div>
    );
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => getPhasePill(v as Phase) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ModuleStatus) },
    { key: 'progress', header: 'Progress', render: (v) => getProgressBar(v as number) },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'target_date', header: 'Target Date', render: (v) => v || '-' },
  ];
  const totalPages = Math.ceil(total / 20);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search modules..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, status: e.target.value as ModuleStatus || undefined, page: 1 })} value={filters.status || ''}>
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, phase: e.target.value as Phase || undefined, page: 1 })} value={filters.phase || ''}>
            <option value="">All</option>
            {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={modules} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => setFilters({ ...filters, page: page - 1 })} disabled={page <= 1}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button onClick={() => setFilters({ ...filters, page: page + 1 })} disabled={page >= totalPages}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Module' : 'Create Module'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as Phase })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.progress || 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.filter((t) => t.is_active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}