import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Wave, ComponentType } from '../types';
import { WAVE_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';

function getStatusPill(status: ComponentStatus) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
  return map[status] || 'pill-gray';
}

function getWaveBadge(wave: Wave) {
  const map: Record<string, string> = { wave_1: 'pill-purple', wave_2: 'pill-indigo', wave_3: 'pill-teal' };
  return map[wave] || 'pill-gray';
}

function getTypeBadge(type: ComponentType) {
  const map: Record<string, string> = { smart: 'pill-blue', presentational: 'pill-green', layout: 'pill-orange', utility: 'pill-gray' };
  return map[type] || 'pill-gray';
}

function getPriorityBadge(priority: number) {
  const map: Record<number, string> = { 1: 'pill-red', 2: 'pill-orange', 3: 'pill-yellow', 4: 'pill-blue', 5: 'pill-gray' };
  return map[priority] || 'pill-gray';
}

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    wave: (searchParams.get('wave') as Wave) || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    component_type: (searchParams.get('component_type') as ComponentType) || undefined,
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<ComponentCreate>({
    name: '', angular_path: '', vue_path: '', wave: 'wave_1', component_type: 'smart', priority: 3, dependencies: [], description: '', notes: ''
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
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

  useEffect(() => { loadData(filters); }, [filters]);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
      setSearchParams((p) => { val ? p.set('search', val) : p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof ComponentListParams, val: string) => {
    setFilters((f) => ({ ...f, [key]: val || undefined, page: 1 }));
    setSearchParams((p) => { val ? p.set(key, val) : p.delete(key); return p; });
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component({
        ...form,
        dependencies: typeof form.dependencies === 'string' ? (form.dependencies as string).split(',').map((s) => s.trim()).filter(Boolean) : form.dependencies,
      });
      setToast('Component created');
      setModalOpen(false);
      setForm({ name: '', angular_path: '', vue_path: '', wave: 'wave_1', component_type: 'smart', priority: 3, dependencies: [], description: '', notes: '' });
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
      const updateData: ComponentUpdate = { ...form };
      if (typeof form.dependencies === 'string') {
        updateData.dependencies = (form.dependencies as string).split(',').map((s) => s.trim()).filter(Boolean);
      }
      await update_component(editItem.id, updateData);
      setToast('Component updated');
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: ComponentResponse, status: ComponentStatus) => {
    try {
      await update_component(item.id, { status });
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status } : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (item: ComponentResponse) => {
    setForm({
      name: item.name,
      description: item.description || '',
      angular_path: item.angular_path,
      vue_path: item.vue_path,
      wave: item.wave,
      component_type: item.component_type,
      priority: item.priority,
      dependencies: item.dependencies,
      notes: item.notes || '',
    });
    setEditItem(item);
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => <span className={`pill ${getWaveBadge(v as Wave)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'component_type', header: 'Type', render: (v) => <span className={`pill ${getTypeBadge(v as ComponentType)}`}>{String(v)}</span> },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select className="inline-select" value={String(v)} onClick={(e) => e.stopPropagation()} onChange={(e) => handleStatusChange(row, e.target.value as ComponentStatus)}>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`badge ${getPriorityBadge(v as number)}`}>{String(v)}</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', angular_path: '', vue_path: '', wave: 'wave_1', component_type: 'smart', priority: 3, dependencies: [], description: '', notes: '' }); setModalOpen(true); }}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.wave || ''} onChange={(e) => handleFilterChange('wave', e.target.value)}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={(e) => handleFilterChange('component_type', e.target.value)}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : items.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No components found</p>
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}>Add your first component</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/components/${row.id}`)} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(modalOpen || editItem) && (
        <div className="modal-overlay" onClick={() => { setModalOpen(false); setEditItem(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Component' : 'New Component'}</span>
              <button className="modal-close" onClick={() => { setModalOpen(false); setEditItem(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Angular Path</label><input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Vue Path</label><input className="form-input" value={form.vue_path} onChange={(e) => setForm({ ...form, vue_path: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Wave</label><select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: e.target.value as Wave })}>{WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>{COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority (1-5)</label><input type="number" min={1} max={5} className="form-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Dependencies (comma-separated)</label><input className="form-input" value={Array.isArray(form.dependencies) ? form.dependencies.join(', ') : form.dependencies} onChange={(e) => setForm({ ...form, dependencies: e.target.value.split(',').map((s) => s.trim()) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setModalOpen(false); setEditItem(null); }}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name || !form.angular_path || !form.vue_path} onClick={editItem ? handleUpdate : handleCreate}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}