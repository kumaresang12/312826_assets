import { useState, useEffect } from 'react';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectSeverity, DefectStatus, DefectListParams, ComponentResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const severityPillClass: Record<DefectSeverity, string> = {
  p0: 'pill-red',
  p1: 'pill-orange',
  p2: 'pill-yellow',
  p3: 'pill-gray'
};
const statusPillClass: Record<DefectStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray'
};
export default function DefectsPage() {
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'p2', status: 'open' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const data = await list_defects(params);
      setDefects(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300));
  };
  const handleCreate = () => {
    setEditingItem(null);
    setForm({ title: '', severity: 'p2', status: 'open' });
    setShowModal(true);
  };
  const handleEdit = (item: DefectResponse) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      description: item.description || '',
      component_id: item.component_id,
      severity: item.severity,
      status: item.status,
      assignee: item.assignee || '',
      root_cause: item.root_cause || '',
      resolution: item.resolution || ''
    });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects(defects.filter(d => d.id !== id));
      showToast('Defect deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const updateData: DefectUpdate = { title: form.title, description: form.description, component_id: form.component_id, severity: form.severity, status: form.status, assignee: form.assignee, root_cause: form.root_cause, resolution: form.resolution };
        const updated = await update_defect(editingItem.id, updateData);
        setDefects(defects.map(d => d.id === updated.id ? updated : d));
        showToast('Defect updated', 'success');
      } else {
        await create_defect(form);
        loadData(filters);
        showToast('Defect created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'Defect #' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${severityPillClass[v as DefectSeverity]}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as DefectStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'component_name', header: 'Component', render: (v) => <span>{String(v || '-')}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => <span>{String(v || '-')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => <span style={{ fontSize: 12 }}>{formatDate(String(v))}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search defects..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: (e.target.value || undefined) as DefectSeverity | undefined, page: 1 })}>
          <option value="">All Severity</option>
          {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as DefectStatus | undefined, page: 1 })}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable data={defects} columns={columns} loading={loading} emptyMessage="No defects found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={5000} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as DefectSeverity })} required>
                    {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || null })}>
                    <option value="">No component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} maxLength={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} maxLength={2000} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}