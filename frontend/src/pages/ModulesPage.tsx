import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({ search: '', status: searchParams.get('status') as ModuleListParams['status'] || undefined, phase: undefined, priority: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 0, priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(p);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', phase: 0, priority: 'medium' }); setShowModal(true); };
  const openEdit = (item: ModuleResponse) => { setEditItem(item); setForm({ name: item.name, description: item.description, phase: item.phase, priority: item.priority, status: item.status, progress: item.progress, angular_loc: item.angular_loc, react_loc: item.react_loc, test_coverage: item.test_coverage, due_date: item.due_date }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_module(editItem.id, form as ModuleUpdate);
        setModules(m => m.map(x => x.id === updated.id ? updated : x));
        showToast('Module updated');
      } else {
        await create_module(form);
        loadData(filters);
        showToast('Module created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try { await delete_module(id); setModules(m => m.filter(x => x.id !== id)); showToast('Module deleted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (item: ModuleResponse, newStatus: string) => {
    try {
      const updated = await update_module(item.id, { status: newStatus as ModuleUpdate['status'] });
      setModules(m => m.map(x => x.id === updated.id ? updated : x));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span>Phase {String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="status-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value)}>
        {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityColors[String(v)]}`}>{String(v)}</span> },
    { key: 'progress', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'test_coverage', header: 'Coverage', render: (v) => v !== undefined && v !== null ? (
      <span className={Number(v) < 70 ? 'overdue' : Number(v) < 80 ? '' : ''}>{Number(v).toFixed(1)}%</span>
    ) : '-' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Modules ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search modules..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase ?? ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {[0,1,2,3,4].map(p => <option key={p} value={p}>Phase {p}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ModuleListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={modules} columns={columns} loading={loading} onRowClick={row => navigate(`/modules/${row.id}`)} emptyMessage="No modules found. Click 'Add Module' to create one." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Module' : 'Create Module'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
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
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: Number(e.target.value) }))}>
                  {[0,1,2,3,4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as ModuleCreate['priority'] }))}>
                  {MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ModuleCreate['status'] }))}>
                  {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.progress ?? ''} onChange={e => setForm(f => ({ ...f, progress: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular LOC</label>
                <input type="number" className="form-input" min="0" value={form.angular_loc ?? ''} onChange={e => setForm(f => ({ ...f, angular_loc: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React LOC</label>
                <input type="number" className="form-input" min="0" value={form.react_loc ?? ''} onChange={e => setForm(f => ({ ...f, react_loc: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.test_coverage ?? ''} onChange={e => setForm(f => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}