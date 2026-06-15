import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_page_objects, get_page_object, create_page_object, update_page_object, delete_page_object } from '../api-client';
import type { PageObject, PageObjectCreate, PageObjectListParams } from '../types';
import { COMPONENT_TYPE_OPTIONS, PAGE_OBJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PageObjectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<PageObject[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<PageObject | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<PageObject | null>(null);
  const [form, setForm] = useState<PageObjectCreate>({ name: '', class_name: '', component_type: 'base_page' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<PageObjectListParams>({});
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await get_page_objects({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_page_object(itemId);
      setDetail(data);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (id) { loadDetail(id); } else { setDetail(null); } }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_page_object(form);
      showToast('success', 'Page object created');
      setModalOpen(false);
      setForm({ name: '', class_name: '', component_type: 'base_page' });
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_page_object(editItem.id, form);
      showToast('success', 'Page object updated');
      setModalOpen(false);
      setEditItem(null);
      loadData();
      if (id === editItem.id) loadDetail(id);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: PageObject) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_page_object(item.id);
      showToast('success', 'Page object deleted');
      loadData();
      if (id === item.id) navigate('/page-objects');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', class_name: '', component_type: 'base_page', status: 'draft' });
    setModalOpen(true);
  };
  const openEdit = (item: PageObject) => {
    setEditItem(item);
    setForm({
      name: item.name,
      class_name: item.class_name,
      description: item.description,
      component_type: item.component_type,
      file_path: item.file_path,
      status: item.status,
      locators: item.locators,
      methods: item.methods,
      wait_strategies: item.wait_strategies,
      notes: item.notes,
    });
    setModalOpen(true);
  };
  const columns: Column<PageObject>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'class_name', header: 'Class Name' },
    { key: 'component_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'reuse_count', header: 'Reuse', render: (v) => <span style={{ fontWeight: 600 }}>{String(v)}</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/page-objects/${row.id}`)} title="View">👁</button>
          <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑</button>
        </div>
      )
    },
  ];
  if (id && detail) {
    return (
      <div className="detail-page">
        {detailLoading ? <div className="loading-skeleton" style={{ height: '400px' }} /> : (
          <>
            <div className="detail-header">
              <div>
                <div className="detail-title">{detail.name}</div>
                <div className="detail-meta">
                  <span className={`pill pill-${detail.component_type}`}>{detail.component_type.replace('_', ' ')}</span>
                  <span className={`pill pill-${detail.status}`}>{detail.status}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => navigate('/page-objects')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEdit(detail)}>Edit</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Details</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Class Name</label><div className="detail-item-value">{detail.class_name}</div></div>
                    <div className="detail-item"><label>File Path</label><div className="detail-item-value">{detail.file_path || '-'}</div></div>
                    <div className="detail-item"><label>Reuse Count</label><div className="detail-item-value">{detail.reuse_count}</div></div>
                    <div className="detail-item"><label>Created</label><div className="detail-item-value">{new Date(detail.created_at).toLocaleString()}</div></div>
                  </div>
                </div>
                {detail.locators && Object.keys(detail.locators).length > 0 && (
                  <div className="detail-section">
                    <div className="detail-section-title">Locators</div>
                    <div className="detail-content">{JSON.stringify(detail.locators, null, 2)}</div>
                  </div>
                )}
                {detail.methods && detail.methods.length > 0 && (
                  <div className="detail-section">
                    <div className="detail-section-title">Methods</div>
                    <div className="detail-content">{detail.methods.join(', ')}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editItem ? 'Edit Page Object' : 'Add Page Object'}</h3>
                <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Name <span className="required">*</span></label>
                    <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Class Name <span className="required">*</span></label>
                    <input className="form-input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Component Type <span className="required">*</span></label>
                    <select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as typeof form.component_type })}>
                      {COMPONENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select className="form-select" value={form.status || 'draft'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                      {PAGE_OBJECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>File Path</label>
                  <input className="form-input" value={form.file_path || ''} onChange={e => setForm({ ...form, file_path: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving || !form.name || !form.class_name}>
                  {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Page Objects</h1>
          <p className="page-subtitle">{total} page objects found</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Page Object</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="form-select" value={filters.component_type || ''} onChange={e => setFilters({ ...filters, component_type: e.target.value as typeof filters.component_type || undefined })}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as typeof filters.status || undefined })}>
            <option value="">All</option>
            {PAGE_OBJECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({})}>Clear</button>
        </div>
      </div>
      <DataTable data={items} columns={columns} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>Prev</button>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Page Object' : 'Add Page Object'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Name <span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Class Name <span className="required">*</span></label>
                  <input className="form-input" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Component Type <span className="required">*</span></label>
                  <select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as typeof form.component_type })}>
                    {COMPONENT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || 'draft'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {PAGE_OBJECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>File Path</label>
                <input className="form-input" value={form.file_path || ''} onChange={e => setForm({ ...form, file_path: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving || !form.name || !form.class_name}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}