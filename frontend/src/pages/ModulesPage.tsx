import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-purple', completed: 'pill-green' };
const phasePillClass: Record<string, string> = { phase_0: 'pill-gray', phase_1: 'pill-lightblue', phase_2: 'pill-blue', phase_3: 'pill-indigo', phase_4: 'pill-green' };
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleListParams['status']) || undefined,
    phase: (searchParams.get('phase') as ModuleListParams['phase']) || undefined,
    sort_by: searchParams.get('sort_by') || 'name',
    order: (searchParams.get('order') as 'asc' | 'desc') || 'asc',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 'phase_0' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const updateFilters = (updates: Partial<ModuleListParams>) => {
    const newFilters = { ...filters, ...updates, page: updates.page ?? 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, String(v)); });
    setSearchParams(params);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => updateFilters({ search: value }), 300));
  };
  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    updateFilters({ sort_by: key, order: newOrder });
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', phase: 'phase_0', status: 'not_started', traffic_percentage: 0 }); setModalOpen(true); };
  const openEdit = (item: ModuleResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description || '', phase: item.phase, status: item.status, traffic_percentage: item.traffic_percentage, owner: item.owner || '', target_week: item.target_week || undefined }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_module(editItem.id, form as ModuleUpdate);
        setModules(prev => prev.map(m => m.id === updated.id ? updated : m));
        setToast('Module updated successfully');
      } else {
        await create_module(form);
        await loadData(filters);
        setToast('Module created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setModules(prev => prev.filter(m => m.id !== id));
      setToast('Module deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span className={`pill ${phasePillClass[v as string] || 'pill-gray'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as string] || 'pill-gray'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'traffic_percentage', header: 'Traffic', render: (v) => (<div className="progress-container"><div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div><span className="progress-label">{v}%</span></div>) },
    { key: 'owner', header: 'Owner', render: (v) => v || '—' },
    { key: 'target_week', header: 'Target Week', render: (v) => v ? `W${v}` : '—' },
    { key: 'defect_count', header: 'Defects' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search modules..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => updateFilters({ status: e.target.value as ModuleListParams['status'] || undefined })}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => updateFilters({ phase: e.target.value as ModuleListParams['phase'] || undefined })}>
          <option value="">All Phases</option>
          {MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
        <div style={{ flex: 1 }}></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      {loading ? <div className="loading">Loading modules...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : modules.length === 0 ? (
        <div className="empty-state"><p>No modules found.</p><button className="btn btn-primary" onClick={openCreate}>Create Module</button></div>
      ) : (
        <div className="card">
          <DataTable data={modules} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => navigate(`/modules/${row.id}`)} title="View">👁️</button>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {modules.length} of {total} modules</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => updateFilters({ page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => updateFilters({ page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Module' : 'Create Module'}</h2>
              <button className="btn btn-icon" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value as ModuleCreate['phase'] })} required>
                    {MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'not_started'} onChange={e => setForm({ ...form, status: e.target.value as ModuleCreate['status'] })}>
                    {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Traffic %</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.traffic_percentage || 0} onChange={e => setForm({ ...form, traffic_percentage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <input type="text" className="form-input" value={form.owner || ''} onChange={e => setForm({ ...form, owner: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Week (1-40)</label>
                  <input type="number" className="form-input" min={1} max={40} value={form.target_week || ''} onChange={e => setForm({ ...form, target_week: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}