import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-orange', completed: 'pill-green', rolled_back: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleListParams['status']) || undefined,
    phase: (searchParams.get('phase') as ModuleListParams['phase']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 'phase_1' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadModules(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ModuleListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };
  const openCreateModal = () => {
    setEditingModule(null);
    setForm({ name: '', phase: 'phase_1', status: 'not_started', progress_percent: 0 });
    setShowModal(true);
  };
  const openEditModal = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setForm({
      name: mod.name,
      description: mod.description,
      phase: mod.phase,
      status: mod.status,
      progress_percent: mod.progress_percent,
      target_date: mod.target_date,
      test_coverage_percent: mod.test_coverage_percent,
      notes: mod.notes,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingModule) {
        const updated = await update_module(editingModule.id, form as ModuleUpdate);
        setModules((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Module updated successfully');
      } else {
        const created = await create_module(form);
        setModules((m) => [created, ...m]);
        setToast('Module created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setModules((m) => m.filter((x) => x.id !== mod.id));
      setToast('Module deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span className="pill pill-purple">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ minWidth: '100px' }}>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <small>{v}%</small>
      </div>
    )},
    { key: 'test_coverage_percent', header: 'Test Coverage', render: (v) => v != null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'target_date', header: 'Target Date', render: (v) => v ? String(v) : '-' },
    { key: 'task_count', header: 'Tasks' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Module</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search modules..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select value={filters.phase || ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
            <option value="">All Phases</option>
            {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading modules...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : modules.length === 0 ? (
          <div className="empty-state">
            <p>No modules found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Create First Module</button>
          </div>
        ) : (
          <>
            <DataTable
              data={modules}
              columns={columns}
              onRowClick={(row) => navigate(`/modules/${row.id}`)}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingModule ? 'Edit Module' : 'Create Module'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phase *</label>
                <select value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ModuleCreate['phase'] })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleCreate['status'] })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Progress (%)</label>
                <input type="number" min="0" max="100" value={form.progress_percent || 0} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Target Date</label>
                <input type="date" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Test Coverage (%)</label>
                <input type="number" min="0" max="100" step="0.1" value={form.test_coverage_percent || ''} onChange={(e) => setForm({ ...form, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingModule ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}