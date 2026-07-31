import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, list_teams, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, TeamResponse, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    wave: undefined,
    team_id: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', wave: 1, team_id: '' });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ModuleListParams, p: number) => {
    setLoading(true);
    try {
      const data = await list_modules({ ...params, page: p, page_size: 20 });
      setModules(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const data = await list_teams({ page_size: 100 });
      setTeams(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300));
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_module(form);
      setShowModal(false);
      setForm({ name: '', wave: 1, team_id: '' });
      setToast('Module created successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_module(editItem.id, editForm);
      setEditItem(null);
      setToast('Module updated successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (mod: ModuleResponse, newStatus: ModuleStatus) => {
    try {
      await update_module(mod.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (mod: ModuleResponse) => {
    setEditItem(mod);
    setEditForm({
      name: mod.name,
      description: mod.description || '',
      wave: mod.wave,
      team_id: mod.team_id,
      status: mod.status,
      progress: mod.progress,
      estimated_hours: mod.estimated_hours || undefined,
      actual_hours: mod.actual_hours || undefined,
      due_date: mod.due_date || '',
      components_count: mod.components_count,
    });
  };

  const getStatusPillClass = (status: ModuleStatus) => {
    switch (status) {
      case 'not_started': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'testing': return 'pill-yellow';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'team_name', header: 'Team' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${getStatusPillClass(v as ModuleStatus)}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }} style={{ cursor: 'pointer' }}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown-menu">
            {MODULE_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'progress', header: 'Progress', render: (v) => (
      <div>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }}></div>
        </div>
        <span className="progress-text">{v}%</span>
      </div>
    )},
    { key: 'components_count', header: 'Components' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue-badge">⚠ Overdue</span> : '-' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search modules..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as ModuleStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={e => { setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined })); setPage(1); }}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select className="filter-select" value={filters.team_id || ''} onChange={e => { setFilters(f => ({ ...f, team_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Teams</option>
          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<ModuleResponse>
            data={modules}
            columns={columns}
            onRowClick={(row) => navigate(`/modules/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Module</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Team</label>
                <select className="form-select" value={form.team_id} onChange={e => setForm(f => ({ ...f, team_id: e.target.value }))}>
                  <option value="">Select team...</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Components Count</label>
                <input className="form-input" type="number" value={form.components_count || 0} onChange={e => setForm(f => ({ ...f, components_count: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.team_id}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editForm.wave || 1} onChange={e => setEditForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Team</label>
                <select className="form-select" value={editForm.team_id || ''} onChange={e => setEditForm(f => ({ ...f, team_id: e.target.value }))}>
                  <option value="">Select team...</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || 'not_started'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.progress ?? 0} onChange={e => setEditForm(f => ({ ...f, progress: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={editForm.estimated_hours || ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" value={editForm.actual_hours || ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Components Count</label>
                <input className="form-input" type="number" value={editForm.components_count ?? 0} onChange={e => setEditForm(f => ({ ...f, components_count: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}