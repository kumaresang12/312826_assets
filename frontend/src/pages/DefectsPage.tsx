import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, Component } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Defect[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as DefectListParams['status'] | null;
  const [filters, setFilters] = useState<DefectListParams>({ status: initialStatus ?? undefined });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'medium', status: 'open' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const [defectsRes, compsRes] = await Promise.all([
        list_defects({ ...params, page, page_size: pageSize }),
        list_components({ page_size: 100 }),
      ]);
      setItems(defectsRes.items);
      setTotal(defectsRes.total);
      setComponents(compsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'medium', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (item: Defect) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description ?? undefined,
      component_id: item.component_id ?? undefined,
      severity: item.severity,
      status: item.status,
      reported_by: item.reported_by ?? undefined,
      assigned_to: item.assigned_to ?? undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = {
          ...form,
          resolution_notes: (form as DefectUpdate).resolution_notes,
        };
        const updated = await update_defect(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Defect reported');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getSeverityClass = (severity: string) => {
    return `pill pill-${severity}`;
  };
  const getStatusClass = (status: string) => {
    return `pill pill-${status.replace('_', '-')}`;
  };
  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: (v) => v ?? '-' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={getSeverityClass(String(v))}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusClass(String(v))}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assignee', render: (v) => v ?? '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Defect</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search defects..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.severity ?? ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status ?? ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_id ?? ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No defects found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Report First Defect</button>
          </div>
        ) : (
          <>
            <DataTable<Defect>
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/defects/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Component</label>
              <select className="form-select" value={form.component_id ?? ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                <option value="">None</option>
                {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status ?? 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reported By</label>
              <input className="form-input" value={form.reported_by ?? ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To</label>
              <input className="form-input" value={form.assigned_to ?? ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
            </div>
            {editItem && (
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={(form as DefectUpdate).resolution_notes ?? ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value } as DefectCreate)} />
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}