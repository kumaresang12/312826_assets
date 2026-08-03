import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, Component, DefectStatus } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Defect[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    severity: (searchParams.get('severity') as DefectListParams['severity']) || undefined,
    status: (searchParams.get('status') as DefectListParams['status']) || undefined,
    component_id: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', severity: 'minor', component_id: '', reported_by: '' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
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

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', description: '', severity: 'minor', component_id: '', reported_by: '' });
      setToast('Defect reported successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_defect(editItem.id, editForm);
      setEditItem(null);
      setToast('Defect updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: DefectStatus) => {
    try {
      await update_defect(id, { status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (item: Defect) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id,
      resolution_notes: item.resolution_notes
    });
  };

  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${String(v)}`}>{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown" onClick={e => e.stopPropagation()}>
          <span
            className={`pill pill-${String(v)}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {DEFECT_STATUS_OPTIONS.map(s => (
                <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'component_name', header: 'Component' },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Report Defect</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search defects..."
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={e => setFilters(f => ({ ...f, severity: e.target.value as DefectListParams['severity'] || undefined, page: 1 }))}
        >
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as DefectListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span>Page {page} of {totalPages} ({total} items)</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Report Defect</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectCreate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select component...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reported By</label>
                <input className="form-input" value={form.reported_by} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.title || !form.description || !form.component_id || !form.reported_by}>{saving ? 'Saving...' : 'Report'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as DefectUpdate['severity'] }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DefectUpdate['status'] }))}>
                  {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={editForm.component_id || ''} onChange={e => setEditForm(f => ({ ...f, component_id: e.target.value }))}>
                  <option value="">Select component...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}