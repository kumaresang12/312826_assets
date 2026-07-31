import { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, Severity, DefectStatus, Component } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
export default function DefectsPage() {
  const [defects, setDefects] = useState<Defect[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [components, setComponents] = useState<Component[]>([]);
  const [filters, setFilters] = useState<DefectListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'p2', status: 'open' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setDefects(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    loadComponents();
  }, []);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_defect(form);
      setModalOpen(false);
      setForm({ title: '', severity: 'p2', status: 'open' });
      loadData(filters);
      setToast('Defect created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    const updateData: DefectUpdate = {
      component_id: form.component_id,
      title: form.title,
      description: form.description,
      severity: form.severity,
      status: form.status,
      assigned_to: form.assigned_to,
      root_cause: form.root_cause,
      resolution: form.resolution
    };
    try {
      await update_defect(editItem.id, updateData);
      setEditItem(null);
      loadData(filters);
      setToast('Defect updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: Defect) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await delete_defect(item.id);
      loadData(filters);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSeverityChange = async (item: Defect, severity: Severity) => {
    try {
      await update_defect(item.id, { severity });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: Defect, status: DefectStatus) => {
    try {
      await update_defect(item.id, { status });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: Defect) => {
    setEditItem(item);
    setForm({
      component_id: item.component_id || undefined,
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to || '',
      root_cause: item.root_cause || '',
      resolution: item.resolution || ''
    });
  };
  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${row.severity}`} value={row.severity} onChange={e => handleSeverityChange(row, e.target.value as Severity)}>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
      </div>
    )},
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${row.status}`} value={row.status} onChange={e => handleStatusChange(row, e.target.value as DefectStatus)}>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h2>Defects</h2>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Defect</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Component</label>
          <select value={filters.component_id || ''} onChange={e => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Severity</label>
          <select value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as Severity || undefined, page: 1 })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DefectStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={defects} columns={columns} loading={loading} emptyMessage="No defects found." />
        <div className="pagination">
          <div className="pagination-info">Showing {defects.length} of {total}</div>
          <div className="pagination-controls">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            <button disabled={defects.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Add Defect</h3><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Title <span className="required">*</span></label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label>Component</label><select value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}><option value="">None</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Severity <span className="required">*</span></label><select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Assigned To</label><input value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
              <div className="form-group"><label>Root Cause</label><textarea value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} /></div>
              <div className="form-group"><label>Resolution</label><textarea value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Defect</h3><button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Title <span className="required">*</span></label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label>Component</label><select value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}><option value="">None</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Severity <span className="required">*</span></label><select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Severity })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Assigned To</label><input value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
              <div className="form-group"><label>Root Cause</label><textarea value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} /></div>
              <div className="form-group"><label>Resolution</label><textarea value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}