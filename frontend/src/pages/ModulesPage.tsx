import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, TeamMemberResponse } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-red' };
const phaseColors: Record<string, string> = { foundation: 'pill-purple', pilot: 'pill-blue', core: 'pill-teal', complete: 'pill-green' };

export default function ModulesPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '', status: initialStatus as ModuleListParams['status'], phase: undefined,
    sort_by: 'priority', order: 'asc', page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 'foundation', priority: 1, planned_start_week: 1, planned_end_week: 4 });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const [modulesRes, teamRes] = await Promise.all([list_modules(params), list_team_members({ page_size: 100 })]);
      setModules(modulesRes.items);
      setTotal(modulesRes.total);
      setTeamMembers(teamRes.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters.status, filters.phase, filters.sort_by, filters.order, filters.page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  useEffect(() => { if (filters.search !== undefined) loadData(filters); }, [filters.search]);

  const handleSort = (key: keyof ModuleResponse) => {
    const sortMap: Record<string, ModuleListParams['sort_by']> = { name: 'name', priority: 'priority', progress_percent: 'progress_percent' };
    if (sortMap[key as string]) {
      setFilters(f => ({ ...f, sort_by: sortMap[key as string], order: f.sort_by === sortMap[key as string] && f.order === 'asc' ? 'desc' : 'asc' }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_module(form);
      setShowModal(false);
      setForm({ name: '', phase: 'foundation', priority: 1, planned_start_week: 1, planned_end_week: 4 });
      loadData(filters);
      setToast('Module created');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, editForm);
      setEditingModule(null);
      loadData(filters);
      setToast('Module updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      loadData(filters);
      setToast('Module deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleStatusChange = async (mod: ModuleResponse, newStatus: string) => {
    try {
      await update_module(mod.id, { status: newStatus as ModuleUpdate['status'] });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description ?? undefined,
      phase: mod.phase,
      status: mod.status,
      priority: mod.priority,
      progress_percent: mod.progress_percent,
      planned_start_week: mod.planned_start_week,
      planned_end_week: mod.planned_end_week,
      actual_start_week: mod.actual_start_week,
      actual_end_week: mod.actual_end_week,
      assigned_member_id: mod.assigned_member_id,
      angular_components_count: mod.angular_components_count,
      react_components_migrated: mod.react_components_migrated,
      test_coverage_percent: mod.test_coverage_percent,
      notes: mod.notes ?? undefined,
    });
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'phase', header: 'Phase', render: v => <span className={`pill ${phaseColors[v as string]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', sortable: true },
    { key: 'progress_percent', header: 'Progress', sortable: true, render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'assigned_member_name', header: 'Assignee', render: v => v || '—' },
    { key: 'planned_start_week', header: 'Start Week' },
    { key: 'planned_end_week', header: 'End Week' },
    { key: 'test_coverage_percent', header: 'Coverage', render: v => {
      const n = Number(v);
      const color = n < 60 ? 'pill-red' : n < 85 ? 'pill-yellow' : 'pill-green';
      return <span className={`pill ${color}`}>{n.toFixed(1)}%</span>;
    }},
  ];

  const totalPages = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-input" value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as ModuleListParams['phase'] || undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div className="empty-state"><p>{error}</p></div> : modules.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">📦</div><div className="empty-state-title">No modules found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Create Module</button></div>
        ) : (
          <>
            <DataTable data={modules} columns={columns} onSort={handleSort} sortKey={filters.sort_by as keyof ModuleResponse} sortOrder={filters.order} actions={row => (
              <>
                <button className="btn-icon" onClick={() => navigate(`/modules/${row.id}`)}>👁</button>
                <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>←</button>
              <span className="pagination-info">Page {filters.page} of {totalPages}</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>→</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Module</span><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Phase</label><select className="form-input" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value as ModuleCreate['phase'] }))}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority (1-15)</label><input type="number" className="form-input" min={1} max={15} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Start Week</label><input type="number" className="form-input" min={1} max={36} value={form.planned_start_week} onChange={e => setForm(f => ({ ...f, planned_start_week: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">End Week</label><input type="number" className="form-input" min={1} max={36} value={form.planned_end_week} onChange={e => setForm(f => ({ ...f, planned_end_week: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-input" value={form.assigned_member_id || ''} onChange={e => setForm(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={form.angular_components_count || 0} onChange={e => setForm(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Module</span><button className="btn-icon" onClick={() => setEditingModule(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phase</label><select className="form-input" value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as ModuleUpdate['phase'] }))}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><input type="number" className="form-input" min={1} max={15} value={editForm.priority || 1} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Progress %</label><input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent || 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Start Week</label><input type="number" className="form-input" min={1} max={36} value={editForm.planned_start_week || 1} onChange={e => setEditForm(f => ({ ...f, planned_start_week: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">End Week</label><input type="number" className="form-input" min={1} max={36} value={editForm.planned_end_week || 1} onChange={e => setEditForm(f => ({ ...f, planned_end_week: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Actual Start Week</label><input type="number" className="form-input" min={1} max={36} value={editForm.actual_start_week || ''} onChange={e => setEditForm(f => ({ ...f, actual_start_week: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Actual End Week</label><input type="number" className="form-input" min={1} max={36} value={editForm.actual_end_week || ''} onChange={e => setEditForm(f => ({ ...f, actual_end_week: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-input" value={editForm.assigned_member_id || ''} onChange={e => setEditForm(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={editForm.angular_components_count || 0} onChange={e => setEditForm(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">React Migrated</label><input type="number" className="form-input" min={0} value={editForm.react_components_migrated || 0} onChange={e => setEditForm(f => ({ ...f, react_components_migrated: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Test Coverage %</label><input type="number" className="form-input" min={0} max={100} step={0.1} value={editForm.test_coverage_percent || 0} onChange={e => setEditForm(f => ({ ...f, test_coverage_percent: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}