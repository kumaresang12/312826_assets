import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, list_components, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectStatus, DefectSeverity, ComponentResponse } from '../types';
import { DEFECT_STATUS_OPTIONS, DEFECT_SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDefect, setEditingDefect] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', severity: 'p2' });
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    component_id: searchParams.get('component_id') || '',
    severity: (searchParams.get('severity') as DefectSeverity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
  });
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) { console.error(e); }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const params: DefectListParams = { ...filters, page, page_size: pageSize };
      Object.keys(params).forEach(k => { if (params[k as keyof DefectListParams] === '' || params[k as keyof DefectListParams] === undefined) delete params[k as keyof DefectListParams]; });
      const res = await list_defects(params);
      setDefects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    setDebounceTimer(setTimeout(() => {
      setFilters({ ...filters, search: value });
      setPage(1);
      updateSearchParams({ ...filters, search: value });
    }, 300));
  };
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    setPage(1);
    updateSearchParams(newFilters);
  };
  const updateSearchParams = (f: DefectListParams) => {
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
    setSearchParams(params);
  };
  const openCreateModal = () => {
    setEditingDefect(null);
    setForm({ title: '', description: '', severity: 'p2' });
    setModalOpen(true);
  };
  const openEditModal = (defect: DefectResponse) => {
    setEditingDefect(defect);
    setForm({ title: defect.title, description: defect.description, component_id: defect.component_id || undefined, severity: defect.severity, reported_by: defect.reported_by || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDefect) {
        const data: DefectUpdate = { title: form.title, description: form.description, component_id: form.component_id, severity: form.severity };
        await update_defect(editingDefect.id, data);
        setToast('Defect updated');
      } else {
        const data: DefectCreate = { title: form.title, description: form.description, severity: form.severity };
        if (form.component_id) data.component_id = form.component_id;
        if (form.reported_by) data.reported_by = form.reported_by;
        await create_defect(data);
        setToast('Defect created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (defect: DefectResponse) => {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await delete_defect(defect.id);
      setToast('Defect deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (defect: DefectResponse, status: DefectStatus) => {
    try {
      await update_defect(defect.id, { status });
      setStatusDropdown(null);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getSeverityPill = (severity: DefectSeverity) => {
    const classes: Record<DefectSeverity, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
    return <span className={`pill ${classes[severity]}`} style={severity === 'p0' ? { fontWeight: 700 } : {}}>{severity.toUpperCase()}</span>;
  };
  const getStatusPill = (status: DefectStatus, defectId: string) => {
    const classes: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
    const labels: Record<DefectStatus, string> = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed' };
    return (
      <div className="inline-dropdown">
        <span className={`pill ${classes[status]}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === defectId ? null : defectId)}>{labels[status]}</span>
        {statusDropdown === defectId && (
          <div className="inline-dropdown-menu">
            {DEFECT_STATUS_OPTIONS.map(s => (
              <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(defects.find(d => d.id === defectId)!, s)}>{labels[s]}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'Defect #' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'severity', header: 'Severity', render: (_, row) => getSeverityPill(row.severity) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status, row.id) },
    { key: 'reported_by', header: 'Reported By', render: v => v || '-' },
    { key: 'assigned_to', header: 'Assigned To', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Defect</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search defects..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={e => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<DefectResponse> data={defects} columns={columns} loading={loading} emptyMessage="No defects found" />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {startItem}-{endItem} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingDefect ? 'Edit Defect' : 'Create Defect'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} maxLength={200} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={5000} required style={{ minHeight: '120px' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">No Component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Severity</label>
                  <select className="form-select" value={form.severity || 'p2'} onChange={e => setForm({ ...form, severity: e.target.value as DefectSeverity })} required>
                    {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <input type="text" className="form-input" value={form.reported_by || ''} onChange={e => setForm({ ...form, reported_by: e.target.value })} maxLength={100} />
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}