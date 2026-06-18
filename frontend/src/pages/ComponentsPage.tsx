import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_bundles } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, BundleResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    bundle_id: searchParams.get('bundle_id') || undefined,
    complexity: (searchParams.get('complexity') as ComponentListParams['complexity']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', original_path: '', complexity: 'low' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadBundles = async () => {
      try {
        const data = await list_bundles({ page_size: 100 });
        setBundles(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadBundles();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await list_components({ ...filters, page });
        setComponents(data.items);
        setTotal(data.total);
        setTotalPages(data.total_pages);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(timeout);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', original_path: '', complexity: 'low' });
    setShowModal(true);
  };
  const openEditModal = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      original_path: item.original_path,
      target_path: item.target_path,
      complexity: item.complexity,
      status: item.status,
      bundle_id: item.bundle_id,
      has_memory_leak: item.has_memory_leak,
      orphaned_listeners: item.orphaned_listeners,
      notes: item.notes,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        const updated = await update_component(editItem.id, updateData);
        setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        showToast('Component updated', 'success');
      } else {
        const created = await create_component(form);
        setComponents((prev) => [created, ...prev]);
        showToast('Component created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents((prev) => prev.filter((c) => c.id !== id));
      showToast('Component deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'original_path', header: 'Original Path', render: (v) => <code style={{ fontSize: '0.75rem' }}>{String(v)}</code> },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'bundle_name', header: 'Bundle', render: (v) => v ? String(v) : '-' },
    {
      key: 'has_memory_leak',
      header: 'Issues',
      render: (_, row) => (
        <span>
          {row.has_memory_leak && <span className="warning-icon" title="Memory Leak">⚠️</span>}
          {(row.orphaned_listeners || 0) > 0 && <span title={`${row.orphaned_listeners} orphaned listeners`}> 👂</span>}
        </span>
      ),
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (v) => new Date(String(v)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" title="View" onClick={() => navigate(`/components/${row.id}`)}>👁️</button>
          <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search components..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Bundle</label>
          <select className="filter-select" value={filters.bundle_id || ''} onChange={(e) => handleFilterChange('bundle_id', e.target.value)}>
            <option value="">All Bundles</option>
            {bundles.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={(e) => handleFilterChange('complexity', e.target.value)}>
            <option value="">All Complexities</option>
            {COMPLEXITY_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <DataTable data={components} columns={columns} loading={loading} emptyMessage="No components found. Create your first component!" />
      <div className="pagination">
        <div className="pagination-info">
          Showing {components.length} of {total} components
        </div>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0 0.75rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Original Path <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.original_path} onChange={(e) => setForm({ ...form, original_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Path</label>
                  <input type="text" className="form-input" value={form.target_path || ''} onChange={(e) => setForm({ ...form, target_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity <span className="required">*</span></label>
                  <select className="form-select" required value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as ComponentCreate['complexity'] })}>
                    {COMPLEXITY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentCreate['status'] })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle</label>
                  <select className="form-select" value={form.bundle_id || ''} onChange={(e) => setForm({ ...form, bundle_id: e.target.value || undefined })}>
                    <option value="">No Bundle</option>
                    {bundles.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_memory_leak || false} onChange={(e) => setForm({ ...form, has_memory_leak: e.target.checked })} />
                    Has Memory Leak
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Orphaned Listeners</label>
                  <input type="number" className="form-input" min="0" value={form.orphaned_listeners || 0} onChange={(e) => setForm({ ...form, orphaned_listeners: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}