import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_components, get_component, create_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Wave, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, WAVE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    wave: (searchParams.get('wave') as Wave) || undefined,
    complexity: (searchParams.get('complexity') as Complexity) || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [detailItem, setDetailItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', wave: 'alpha', complexity: 'low', status: 'pending' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    if (id) {
      get_component(id).then(setDetailItem).catch(e => setToast((e as Error).message));
    } else {
      setDetailItem(null);
    }
  }, [id]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_component(form);
      setModalOpen(false);
      setForm({ name: '', angular_path: '', wave: 'alpha', complexity: 'low', status: 'pending' });
      loadData(filters);
      setToast('Component created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_component(editItem.id, form as ComponentUpdate);
      setEditItem(null);
      loadData(filters);
      if (detailItem?.id === editItem.id) {
        const updated = await get_component(editItem.id);
        setDetailItem(updated);
      }
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: Component) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await delete_component(item.id);
      loadData(filters);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: Component, status: ComponentStatus) => {
    try {
      await update_component(item.id, { status });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      angular_path: item.angular_path,
      react_path: item.react_path || '',
      status: item.status,
      wave: item.wave,
      complexity: item.complexity,
      assigned_developer: item.assigned_developer || '',
      estimated_hours: item.estimated_hours || undefined,
      notes: item.notes || ''
    });
  };
  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${row.status}`} value={row.status} onChange={e => handleStatusChange(row, e.target.value as ComponentStatus)}>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'wave', header: 'Wave', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_developer', header: 'Developer', render: (v) => String(v || '-') },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v !== null ? String(v) : '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => v !== null ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  if (detailItem) {
    return (
      <div>
        <div className="card">
          <div className="detail-header">
            <div>
              <h2 className="detail-title">{detailItem.name}</h2>
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <span className={`pill pill-${detailItem.status}`}>{detailItem.status.replace('_', ' ')}</span>
                <span className={`pill pill-${detailItem.wave}`}>{detailItem.wave}</span>
                <span className={`pill pill-${detailItem.complexity}`}>{detailItem.complexity}</span>
              </div>
            </div>
            <div className="detail-actions">
              <button className="btn btn-secondary" onClick={() => navigate('/components')}>← Back</button>
              <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
            </div>
          </div>
          <div className="detail-grid">
            <div className="detail-item"><label>Description</label><p>{detailItem.description || '-'}</p></div>
            <div className="detail-item"><label>Angular Path</label><p>{detailItem.angular_path}</p></div>
            <div className="detail-item"><label>React Path</label><p>{detailItem.react_path || '-'}</p></div>
            <div className="detail-item"><label>Assigned Developer</label><p>{detailItem.assigned_developer || '-'}</p></div>
            <div className="detail-item"><label>Estimated Hours</label><p>{detailItem.estimated_hours ?? '-'}</p></div>
            <div className="detail-item"><label>Actual Hours</label><p>{detailItem.actual_hours ?? '-'}</p></div>
            <div className="detail-item"><label>Notes</label><p>{detailItem.notes || '-'}</p></div>
            <div className="detail-item"><label>Created</label><p>{new Date(detailItem.created_at).toLocaleString()}</p></div>
            <div className="detail-item"><label>Updated</label><p>{new Date(detailItem.updated_at).toLocaleString()}</p></div>
          </div>
        </div>
        {editItem && (
          <div className="modal-overlay" onClick={() => setEditItem(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><h3>Edit Component</h3><button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
              <div className="modal-body">
                <div className="form-group"><label>Name <span className="required">*</span></label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label>Angular Path <span className="required">*</span></label><input value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} /></div>
                  <div className="form-group"><label>React Path</label><input value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>{COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label>Wave <span className="required">*</span></label><select value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Complexity <span className="required">*</span></label><select value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                  <div className="form-group"><label>Assigned Developer</label><input value={form.assigned_developer || ''} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} /></div>
                </div>
                <div className="form-group"><label>Estimated Hours</label><input type="number" min="0" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
            </div>
          </div>
        )}
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h2>Components</h2>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ComponentStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Wave</label>
          <select value={filters.wave || ''} onChange={e => setFilters({ ...filters, wave: e.target.value as Wave || undefined, page: 1 })}>
            <option value="">All</option>
            {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Complexity</label>
          <select value={filters.complexity || ''} onChange={e => setFilters({ ...filters, complexity: e.target.value as Complexity || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={components} columns={columns} loading={loading} onRowClick={row => navigate(`/components/${row.id}`)} emptyMessage="No components found." />
        <div className="pagination">
          <div className="pagination-info">Showing {components.length} of {total}</div>
          <div className="pagination-controls">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            <button disabled={components.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Add Component</h3><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Name <span className="required">*</span></label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Angular Path <span className="required">*</span></label><input value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} /></div>
                <div className="form-group"><label>React Path</label><input value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>{COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label>Wave <span className="required">*</span></label><select value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Complexity <span className="required">*</span></label><select value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label>Assigned Developer</label><input value={form.assigned_developer || ''} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Estimated Hours</label><input type="number" min="0" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Component</h3><button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Name <span className="required">*</span></label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label>Description</label><textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Angular Path <span className="required">*</span></label><input value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} /></div>
                <div className="form-group"><label>React Path</label><input value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>{COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label>Wave <span className="required">*</span></label><select value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Complexity <span className="required">*</span></label><select value={form.complexity} onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label>Assigned Developer</label><input value={form.assigned_developer || ''} onChange={e => setForm({ ...form, assigned_developer: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Estimated Hours</label><input type="number" min="0" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}