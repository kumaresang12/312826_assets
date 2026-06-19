import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module, list_waves } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, WaveResponse, ModuleStatus, Priority } from '../types';
import { MODULE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPillClass(status: ModuleStatus): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'migrated': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

function getPriorityPillClass(priority: Priority): string {
  switch (priority) {
    case 'low': return 'pill pill-gray';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

export default function ModulesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editModule, setEditModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', description: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const [modulesRes, wavesRes] = await Promise.all([
        list_modules({ ...params, page, page_size: 20 }),
        list_waves({ page_size: 100 }),
      ]);
      setModules(modulesRes.items);
      setTotal(modulesRes.total);
      setWaves(wavesRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof ModuleListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    const sp = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) sp.set(k, String(v)); });
    setSearchParams(sp);
  };

  const openCreate = () => {
    setEditModule(null);
    setForm({ name: '', description: '', priority: 'medium' });
    setModalOpen(true);
  };

  const openEdit = (mod: ModuleResponse) => {
    setEditModule(mod);
    setForm({
      name: mod.name,
      description: mod.description,
      priority: mod.priority,
      wave_id: mod.wave_id,
      estimated_hours: mod.estimated_hours,
      dependencies: mod.dependencies,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editModule) {
        const updateData: ModuleUpdate = { ...form };
        await update_module(editModule.id, updateData);
        showToast('Module updated', 'success');
      } else {
        await create_module(form);
        showToast('Module created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      showToast('Module deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (mod: ModuleResponse, newStatus: ModuleStatus) => {
    setStatusDropdown(null);
    try {
      await update_module(mod.id, { status: newStatus });
      setModules((prev) => prev.map((m) => (m.id === mod.id ? { ...m, status: newStatus } : m)));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span className="text-truncate">{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div style={{ position: 'relative' }}>
          <span className={getStatusPillClass(v as ModuleStatus)} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {MODULE_STATUS_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'priority', header: 'Priority', render: (v) => <span className={getPriorityPillClass(v as Priority)}>{String(v)}</span> },
    { key: 'wave_name', header: 'Wave', render: (v) => String(v ?? '-') },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => (v !== null ? String(v) : '-') },
    { key: 'actual_hours', header: 'Act. Hours', render: (v) => (v !== null ? String(v) : '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search modules..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => handleFilterChange('wave_id', e.target.value)}>
          <option value="">All Waves</option>
          {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ModuleResponse> data={modules} columns={columns} loading={loading} emptyMessage="No modules found." onRowClick={(row) => openEdit(row)} />
        {total > 20 && (
          <div className="pagination">
            <span className="pagination-info">Showing {modules.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editModule ? 'Edit Module' : 'Add Module'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}>
                    <option value="">None</option>
                    {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} min="1" />
                </div>
                <div className="form-group">
                  <label className="form-label">Dependencies</label>
                  <textarea className="form-textarea" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}