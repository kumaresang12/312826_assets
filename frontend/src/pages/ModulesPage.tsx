import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, ModulePriority } from '../types';
const statusColors: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', verified: 'pill-green' };
const priorityColors: Record<ModulePriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
export default function ModulesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    priority: (searchParams.get('priority') as ModulePriority) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<ModuleCreate>({ name: '', angular_path: '', priority: 'medium', status: 'pending' });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ModuleListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', priority: 'medium', status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: ModuleResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, angular_path: item.angular_path, react_path: item.react_path, priority: item.priority, status: item.status, notes: item.notes });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_module(editItem.id, form as ModuleUpdate);
        setModules((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Module updated');
      } else {
        const created = await create_module(form);
        setModules((m) => [created, ...m]);
        setTotal((t) => t + 1);
        setToast('Module created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      setModules((m) => m.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Module deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ModuleResponse, newStatus: ModuleStatus) => {
    try {
      const updated = await update_module(item.id, { status: newStatus });
      setModules((m) => m.map((x) => (x.id === updated.id ? updated : x)));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'angular_path', header: 'Angular Path' },
    { key: 'react_path', header: 'React Path', render: (v) => v || '-' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityColors[v as ModulePriority]}`}>{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span className={`pill ${statusColors[v as ModuleStatus]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v)}</span>
          {statusDropdown === row.id && (
            <div className="dropdown">
              {MODULE_STATUS_OPTIONS.map((s) => (
                <button key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s}</button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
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
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priority</option>
          {MODULE_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <DataTable data={modules} columns={columns} keyField="id" loading={loading} emptyMessage="No modules found. Create your first module!" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {modules.length} of {total}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Module' : 'Create Module'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ModulePriority })} required>
                    {MODULE_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                    {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}