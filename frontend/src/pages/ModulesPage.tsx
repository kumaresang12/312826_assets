import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import { MODULE_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, Wave } from '../types';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-purple', completed: 'pill-green' };
  return map[s] || 'pill-gray';
};
export default function ModulesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20, sort_by: 'name', order: 'asc' });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', wave: 'pilot', component_count: 1 });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_modules(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => setFilters(f => ({ ...f, search: searchInput || undefined, page: 1 })), 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSort = (key: string) => {
    setFilters(f => ({ ...f, sort_by: key as ModuleListParams['sort_by'], order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc' }));
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', wave: 'pilot', component_count: 1 }); setShowModal(true); };
  const openEdit = (item: ModuleResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, wave: item.wave, component_count: item.component_count, target_date: item.target_date, assigned_engineer: item.assigned_engineer });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ModuleUpdate = { ...form, status: (document.getElementById('edit-status') as HTMLSelectElement)?.value as ModuleStatus, progress_percent: Number((document.getElementById('edit-progress') as HTMLInputElement)?.value || 0) };
        await update_module(editItem.id, updateData);
        setToast('Module updated');
      } else {
        await create_module(form);
        setToast('Module created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try { await delete_module(id); setToast('Module deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'wave', header: 'Wave', sortable: true, render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, render: v => <span className={`pill ${statusPillClass(v as ModuleStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', sortable: true, render: v => (<><div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div><span className="progress-text">{v}%</span></>) },
    { key: 'component_count', header: 'Components' },
    { key: 'target_date', header: 'Target Date', sortable: true, render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'assigned_engineer', header: 'Engineer', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search modules..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value as Wave || undefined, page: 1 }))}>
            <option value="">All</option>
            {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : items.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">📦</div><div className="empty-state-title">No modules found</div><button className="btn btn-primary" onClick={openCreate}>Add Module</button></div>
      ) : (
        <>
          <DataTable data={items} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} actions={row => (
            <>
              <button className="btn btn-secondary" onClick={() => navigate(`/modules/${row.id}`)}>View</button>
              <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Module' : 'Create Module'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              {editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select id="edit-status" className="form-select" defaultValue={editItem.status}>
                      {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress % <span className="required">*</span></label>
                    <input id="edit-progress" type="number" className="form-input" min="0" max="100" defaultValue={editItem.progress_percent} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Component Count <span className="required">*</span></label>
                <input type="number" className="form-input" min="1" max="100" value={form.component_count} onChange={e => setForm(f => ({ ...f, component_count: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Engineer</label>
                <input className="form-input" value={form.assigned_engineer || ''} onChange={e => setForm(f => ({ ...f, assigned_engineer: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}