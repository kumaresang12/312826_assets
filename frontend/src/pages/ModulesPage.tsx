import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, list_phases, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, PhaseResponse, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', migrating: 'pill-yellow', testing: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getPriorityPill(priority: string) {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${map[priority] || 'pill-gray'}`}>{priority}</span>;
}
function getCoverageDisplay(coverage: number) {
  const color = coverage < 50 ? 'red' : coverage < 80 ? 'yellow' : 'green';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div className="progress-bar" style={{ width: '60px' }}>
        <div className={`progress-fill ${color}`} style={{ width: `${coverage}%` }} />
      </div>
      <span>{coverage.toFixed(1)}%</span>
    </div>
  );
}
export default function ModulesPage() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase_id: '', priority: 'medium', status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const [modulesData, phasesData] = await Promise.all([list_modules(params), list_phases()]);
      setModules(modulesData.items);
      setTotalPages(modulesData.total_pages);
      setPhases(phasesData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300));
  };
  const openCreateModal = () => {
    setEditingModule(null);
    setForm({ name: '', phase_id: phases[0]?.id || '', priority: 'medium', status: 'pending' });
    setShowModal(true);
  };
  const openEditModal = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setForm({ name: mod.name, description: mod.description || '', phase_id: mod.phase_id, priority: mod.priority, angular_loc: mod.angular_loc, status: mod.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingModule) {
        const updateData: ModuleUpdate = { name: form.name, description: form.description, phase_id: form.phase_id, priority: form.priority, angular_loc: form.angular_loc, status: form.status };
        const updated = await update_module(editingModule.id, updateData);
        setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setToast('Module updated successfully');
      } else {
        const created = await create_module(form);
        setModules((prev) => [...prev, created]);
        setToast('Module created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setModules((prev) => prev.filter((m) => m.id !== mod.id));
      setToast('Module deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase_name', header: 'Phase' },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'angular_loc', header: 'Angular LOC' },
    { key: 'react_loc', header: 'React LOC' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => getCoverageDisplay(v as number) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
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
          <input type="text" className="input" placeholder="Search modules..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="select" value={filters.phase_id || ''} onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {MODULE_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading modules...</div> : error ? <div className="error-message">{error}</div> : (
          <DataTable data={modules} columns={columns} keyExtractor={(m) => m.id} onRowClick={(m) => navigate(`/modules/${m.id}`)} />
        )}
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
              <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingModule ? 'Edit Module' : 'Create Module'}</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase_id} onChange={(e) => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select phase</option>
                    {phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ModuleCreate['priority'] })} required>
                    {MODULE_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular LOC</label>
                  <input type="number" className="form-input" value={form.angular_loc || ''} onChange={(e) => setForm({ ...form, angular_loc: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleCreate['status'] })}>
                    {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingModule ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}