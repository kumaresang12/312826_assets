import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_components, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as DefectListParams['status'] || undefined;
  const initialSeverity = searchParams.get('severity') as DefectListParams['severity'] || undefined;
  const [filters, setFilters] = useState<DefectListParams>({ page: 1, page_size: 20, status: initialStatus, severity: initialSeverity });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'minor' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_defects(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof DefectListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'minor' });
    setShowModal(true);
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || undefined,
      component_id: item.component_id || undefined,
      severity: item.severity,
      status: item.status,
      assignee: item.assignee || undefined,
      steps_to_reproduce: item.steps_to_reproduce || undefined,
      expected_behavior: item.expected_behavior || undefined,
      actual_behavior: item.actual_behavior || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = { ...form };
        const updated = await update_defect(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast('Defect created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: DefectResponse, newStatus: string) => {
    try {
      const updated = await update_defect(item.id, { status: newStatus as DefectResponse['status'] });
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: (v) => v ? String(v) : '-' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: (v) => v ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: (v) => <span title={String(v)}>{formatRelativeTime(String(v))}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-icon delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={e => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<DefectResponse> data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/defects/${row.id}`)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectCreate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={e => setForm(f => ({ ...f, status: e.target.value as DefectCreate['status'] }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Behavior</label>
                <textarea className="form-textarea" value={form.expected_behavior || ''} onChange={e => setForm(f => ({ ...f, expected_behavior: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Behavior</label>
                <textarea className="form-textarea" value={form.actual_behavior || ''} onChange={e => setForm(f => ({ ...f, actual_behavior: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default DefectsPage;