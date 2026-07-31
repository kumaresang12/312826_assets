import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Module, Complexity, Wave } from '../types';
import { COMPONENT_STATUS_OPTIONS, MODULE_OPTIONS, WAVE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

const statusPillClass = (s: ComponentStatus) => ({ pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-amber', verified: 'pill-green' }[s]);
const complexityPillClass = (c: Complexity) => ({ low: 'pill-green', medium: 'pill-amber', high: 'pill-red' }[c]);
const waveBadgeClass = (w: Wave) => ({ 1: 'badge-blue', 2: 'badge-purple', 3: 'badge-indigo' }[w]);

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    module: (searchParams.get('module') as Module) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', module: 'feature', wave: 1, angular_path: '', complexity: 'low' });
  const [saving, setSaving] = useState(false);

  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_components({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val }));
      setSearchParams((sp) => { val ? sp.set('search', val) : sp.delete('search'); return sp; });
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof ComponentListParams, val: string) => {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
    setSearchParams((sp) => { val ? sp.set(key, val) : sp.delete(key); return sp; });
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', module: 'feature', wave: 1, angular_path: '', complexity: 'low' });
    setModalOpen(true);
  };

  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', module: item.module, status: item.status, wave: item.wave, angular_path: item.angular_path, react_path: item.react_path || '', complexity: item.complexity, assignee: item.assignee || '', estimated_hours: item.estimated_hours || undefined, notes: item.notes || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Component updated');
      } else {
        await create_component(form);
        await loadData(1);
        setToast('Component created');
      }
      setModalOpen(false);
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
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: Component, newStatus: ComponentStatus) => {
    try {
      const updated = await update_component(item.id, { status: newStatus });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'module', header: 'Module', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'wave', header: 'Wave', render: (v) => <span className={`badge ${waveBadgeClass(v as Wave)}`}>Wave {String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={(e) => e.stopPropagation()} onChange={(e) => handleStatusChange(row, e.target.value as ComponentStatus)}>
        {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${complexityPillClass(v as Complexity)}`}>{String(v)}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => String(v || '-') },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v != null ? String(v) : '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => v != null ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.module || ''} onChange={(e) => handleFilterChange('module', e.target.value)}>
          <option value="">All Modules</option>
          {MODULE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select className="filter-select" value={filters.wave !== undefined ? String(filters.wave) : ''} onChange={(e) => handleFilterChange('wave', e.target.value)}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map((w) => <option key={w} value={w}>Wave {w}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<Component> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/components/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => loadData(page - 1)}>Prev</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button disabled={page >= totalPages} onClick={() => loadData(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Module</label>
                    <select className="form-select" required value={form.module} onChange={(e) => setForm({ ...form, module: e.target.value as Module })}>
                      {MODULE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Wave</label>
                    <select className="form-select" required value={form.wave} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) as Wave })}>
                      {WAVE_OPTIONS.map((w) => <option key={w} value={w}>Wave {w}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Angular Path</label>
                  <input className="form-input" required value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Complexity</label>
                    <select className="form-select" required value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                      {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  {editItem && (
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                        {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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