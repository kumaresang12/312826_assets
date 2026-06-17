import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, get_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    type: undefined,
    status: searchParams.get('status') as ComponentListParams['status'] || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [detailItem, setDetailItem] = useState<ComponentResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState<ComponentCreate>({ name: '', type: 'atom' });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailItem(null);
      loadData();
    }
  }, [id, filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_components(filters);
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
  const loadDetail = async (compId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_component(compId);
      setDetailItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component(form);
      setShowModal(false);
      setForm({ name: '', type: 'atom' });
      setToast('Component created');
      loadData();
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
      const updated = await update_component(editItem.id, editForm);
      setEditItem(null);
      setToast('Component updated');
      if (detailItem?.id === updated.id) setDetailItem(updated);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete component "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      if (detailItem?.id === item.id) navigate('/components');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      type: item.type,
      status: item.status,
      props_schema: item.props_schema || '',
      usage_example: item.usage_example || '',
      figma_link: item.figma_link || '',
      usage_count: item.usage_count,
    });
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'usage_count', header: 'Usage', render: (v) => String(v) },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  if (detailItem || detailLoading) {
    if (detailLoading) return <div className="loading">Loading component...</div>;
    if (!detailItem) return null;
    return (
      <div className="detail-page">
        <div className="detail-header">
          <h1 className="detail-title">{detailItem.name}</h1>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/components')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailItem)}>Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Type</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.type}`}>{detailItem.type}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.status}`}>{detailItem.status}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Usage Count</div>
              <div className="detail-value">{detailItem.usage_count}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Figma Link</div>
              <div className="detail-value">{detailItem.figma_link ? <a href={detailItem.figma_link} target="_blank" rel="noopener noreferrer" className="link">{detailItem.figma_link}</a> : '—'}</div>
            </div>
            <div className="detail-field detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{detailItem.description || '—'}</div>
            </div>
            {detailItem.props_schema && (
              <div className="detail-field detail-full">
                <div className="detail-label">Props Schema</div>
                <div className="code-block">{detailItem.props_schema}</div>
              </div>
            )}
            {detailItem.usage_example && (
              <div className="detail-field detail-full">
                <div className="detail-label">Usage Example</div>
                <div className="code-block">{detailItem.usage_example}</div>
              </div>
            )}
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(detailItem.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
        {editItem && (
          <div className="modal-overlay" onClick={() => setEditItem(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Component</h2>
                <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={editForm.type || ''} onChange={(e) => setEditForm({ ...editForm, type: e.target.value as ComponentUpdate['type'] })}>
                      {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentUpdate['status'] })}>
                      {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Props Schema</label>
                  <textarea className="form-textarea" value={editForm.props_schema || ''} onChange={(e) => setEditForm({ ...editForm, props_schema: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Usage Example</label>
                  <textarea className="form-textarea" value={editForm.usage_example || ''} onChange={(e) => setEditForm({ ...editForm, usage_example: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Figma Link</label>
                    <input className="form-input" value={editForm.figma_link || ''} onChange={(e) => setEditForm({ ...editForm, figma_link: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Usage Count</label>
                    <input className="form-input" type="number" min="0" value={editForm.usage_count ?? ''} onChange={(e) => setEditForm({ ...editForm, usage_count: Number(e.target.value) })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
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
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search components..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.type || ''} onChange={(e) => setFilters({ ...filters, type: e.target.value as ComponentListParams['type'] || undefined, page: 1 })}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as ComponentListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading components...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>No components found</h3>
          <p>Create your first component to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
        </div>
      ) : (
        <>
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/components/${row.id}`)}
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ComponentCreate['type'] })}>
                  {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Props Schema</label>
                <textarea className="form-textarea" value={form.props_schema || ''} onChange={(e) => setForm({ ...form, props_schema: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Usage Example</label>
                <textarea className="form-textarea" value={form.usage_example || ''} onChange={(e) => setForm({ ...form, usage_example: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Figma Link</label>
                <input className="form-input" value={form.figma_link || ''} onChange={(e) => setForm({ ...form, figma_link: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={editForm.type || ''} onChange={(e) => setEditForm({ ...editForm, type: e.target.value as ComponentUpdate['type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentUpdate['status'] })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Props Schema</label>
                <textarea className="form-textarea" value={editForm.props_schema || ''} onChange={(e) => setEditForm({ ...editForm, props_schema: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Usage Example</label>
                <textarea className="form-textarea" value={editForm.usage_example || ''} onChange={(e) => setEditForm({ ...editForm, usage_example: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Figma Link</label>
                  <input className="form-input" value={editForm.figma_link || ''} onChange={(e) => setEditForm({ ...editForm, figma_link: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Usage Count</label>
                  <input className="form-input" type="number" min="0" value={editForm.usage_count ?? ''} onChange={(e) => setEditForm({ ...editForm, usage_count: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}