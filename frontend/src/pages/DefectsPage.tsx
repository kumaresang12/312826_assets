import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_modules } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectSeverity, DefectStatus, ModuleResponse } from '../types';
const severityColors: Record<DefectSeverity, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const statusColors: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    module_id: searchParams.get('module_id') || undefined,
    severity: (searchParams.get('severity') as DefectSeverity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'medium', status: 'open' });
  const [submitting, setSubmitting] = useState(false);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [defRes, modRes] = await Promise.all([list_defects(params), list_modules({ page_size: 100 })]);
      setDefects(defRes.items);
      setTotal(defRes.total);
      setPage(defRes.page);
      setTotalPages(defRes.total_pages);
      setModules(modRes.items);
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
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set(key, value);
    else newParams.delete(key);
    setSearchParams(newParams);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'medium', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description, module_id: item.module_id, severity: item.severity, status: item.status, steps_to_reproduce: item.steps_to_reproduce, actual_result: item.actual_result, expected_result: item.expected_result, assignee: item.assignee });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_defect(editItem.id, form as DefectUpdate);
        setDefects((m) => m.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setDefects((m) => [created, ...m]);
        setTotal((t) => t + 1);
        setToast('Defect created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects((m) => m.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSeverityChange = async (item: DefectResponse, newSeverity: DefectSeverity) => {
    try {
      const updated = await update_defect(item.id, { severity: newSeverity });
      setDefects((m) => m.map((x) => (x.id === updated.id ? updated : x)));
      setSeverityDropdown(null);
      setToast('Severity updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: DefectResponse, newStatus: DefectStatus) => {
    try {
      const updated = await update_defect(item.id, { status: newStatus });
      setDefects((m) => m.map((x) => (x.id === updated.id ? updated : x)));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    {
      key: 'severity',
      header: 'Severity',
      render: (v, row) => (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span className={`pill ${severityColors[v as DefectSeverity]}`} onClick={() => setSeverityDropdown(severityDropdown === row.id ? null : row.id)}>{String(v)}</span>
          {severityDropdown === row.id && (
            <div className="dropdown">
              {DEFECT_SEVERITY_OPTIONS.map((s) => (
                <button key={s} className="dropdown-item" onClick={() => handleSeverityChange(row, s)}>{s}</button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <span className={`pill ${statusColors[v as DefectStatus]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v)}</span>
          {statusDropdown === row.id && (
            <div className="dropdown">
              {DEFECT_STATUS_OPTIONS.map((s) => (
                <button key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s}</button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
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
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => handleFilterChange('module_id', e.target.value)}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={defects} columns={columns} keyField="id" loading={loading} emptyMessage="No defects found. Create your first defect!" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {defects.length} of {total}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Module</label>
                  <select className="form-select" value={form.module_id || ''} onChange={(e) => setForm({ ...form, module_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectSeverity })} required>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={(e) => setForm({ ...form, steps_to_reproduce: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Result</label>
                  <textarea className="form-textarea" value={form.actual_result || ''} onChange={(e) => setForm({ ...form, actual_result: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Result</label>
                  <textarea className="form-textarea" value={form.expected_result || ''} onChange={(e) => setForm({ ...form, expected_result: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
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