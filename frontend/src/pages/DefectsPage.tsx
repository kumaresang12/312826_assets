import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_components, create_defect, update_defect, delete_defect } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, Severity, DefectStatus, Component } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const getSeverityPill = (severity: Severity) => {
  const map: Record<Severity, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
  return <span className={`pill ${map[severity]}`}>{severity}</span>;
};
const getStatusPill = (status: DefectStatus) => {
  const map: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<Defect[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    component_id: undefined,
    severity: (searchParams.get('severity') as Severity) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({
    title: '', description: null, severity: 'medium', status: 'open', component_id: '', resolution_notes: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);

  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setDefects(res.items);
      setTotal(res.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ title: '', description: null, severity: 'medium', status: 'open', component_id: components[0]?.id || '', resolution_notes: null });
    setModalOpen(true);
  };

  const openEditModal = (item: Defect) => {
    setEditItem(item);
    setForm({
      title: item.title, description: item.description, severity: item.severity,
      status: item.status, component_id: item.component_id, resolution_notes: item.resolution_notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = { title: form.title, description: form.description, severity: form.severity, status: form.status, resolution_notes: form.resolution_notes };
        const updated = await update_defect(editItem.id, updateData);
        setDefects((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setDefects((prev) => [created, ...prev]);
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
      setDefects((prev) => prev.filter((d) => d.id !== id));
      setTotal((t) => t - 1);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as Severity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as DefectStatus) },
    { key: 'component_name', header: 'Component' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id' as keyof Defect, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search defects..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters((f) => ({ ...f, severity: (e.target.value || undefined) as Severity | undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as DefectStatus | undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>
        ) : (
          <>
            <DataTable data={defects} columns={columns} keyField="id" onRowClick={(row) => navigate(`/defects/${row.id}`)} />
            {total > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {defects.length} of {total}</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <button className="btn btn-secondary" disabled={defects.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })} disabled={!!editItem}>
                  <option value="">Select component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                    {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title || !form.component_id}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}