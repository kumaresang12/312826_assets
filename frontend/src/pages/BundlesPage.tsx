import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_bundles, create_bundle, update_bundle, delete_bundle } from '../api-client';
import type { BundleResponse, BundleCreate, BundleUpdate, BundleListParams } from '../types';
import { BUNDLE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BundlesPage() {
  const [searchParams] = useSearchParams();
  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<BundleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as BundleListParams['status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BundleResponse | null>(null);
  const [form, setForm] = useState<BundleCreate>({ name: '', priority: 5 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await list_bundles({ ...filters, page });
        setBundles(data.items);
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
  const handleFilterChange = (key: keyof BundleListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', priority: 5 });
    setShowModal(true);
  };
  const openEditModal = (item: BundleResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      priority: item.priority,
      status: item.status,
      target_completion_date: item.target_completion_date,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: BundleUpdate = { ...form };
        const updated = await update_bundle(editItem.id, updateData);
        setBundles((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        showToast('Bundle updated', 'success');
      } else {
        const created = await create_bundle(form);
        setBundles((prev) => [created, ...prev]);
        showToast('Bundle created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this bundle? This will fail if components are assigned.')) return;
    try {
      await delete_bundle(id);
      setBundles((prev) => prev.filter((b) => b.id !== id));
      showToast('Bundle deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<BundleResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'priority', header: 'Priority', render: (v) => <span style={{ fontWeight: 600 }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'component_count', header: 'Components', render: (v) => String(v ?? 0) },
    { key: 'migrated_count', header: 'Migrated', render: (v) => String(v ?? 0) },
    {
      key: 'target_completion_date',
      header: 'Target Date',
      render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-',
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
          <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bundles</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Bundle</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search bundles..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {BUNDLE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <DataTable data={bundles} columns={columns} loading={loading} emptyMessage="No bundles found. Create your first bundle!" />
      <div className="pagination">
        <div className="pagination-info">
          Showing {bundles.length} of {total} bundles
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
              <h2 className="modal-title">{editItem ? 'Edit Bundle' : 'Add Bundle'}</h2>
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
                  <label className="form-label">Priority (1-10) <span className="required">*</span></label>
                  <input type="number" className="form-input" required min="1" max="10" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'planned'} onChange={(e) => setForm({ ...form, status: e.target.value as BundleCreate['status'] })}>
                    {BUNDLE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Completion Date</label>
                  <input type="date" className="form-input" value={form.target_completion_date || ''} onChange={(e) => setForm({ ...form, target_completion_date: e.target.value || undefined })} />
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