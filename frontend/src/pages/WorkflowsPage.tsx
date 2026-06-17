import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_workflows, create_workflow, update_workflow, delete_workflow, get_workflow } from '../api-client';
import type { WorkflowResponse, WorkflowCreate, WorkflowUpdate, WorkflowListParams } from '../types';
import { WORKFLOW_STATUS_OPTIONS, WORKFLOW_TIER_OPTIONS, WORKFLOW_CATEGORY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function WorkflowsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<WorkflowListParams>({
    search: '',
    status: searchParams.get('status') as WorkflowListParams['status'] || undefined,
    tier: undefined,
    category: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WorkflowResponse | null>(null);
  const [detailItem, setDetailItem] = useState<WorkflowResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState<WorkflowCreate>({ name: '', tier: 'tier_1', category: 'authentication' });
  const [editForm, setEditForm] = useState<WorkflowUpdate>({});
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
      const res = await list_workflows(filters);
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
  const loadDetail = async (wfId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_workflow(wfId);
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
      await create_workflow(form);
      setShowModal(false);
      setForm({ name: '', tier: 'tier_1', category: 'authentication' });
      setToast('Workflow created');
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
      const updated = await update_workflow(editItem.id, editForm);
      setEditItem(null);
      setToast('Workflow updated');
      if (detailItem?.id === updated.id) setDetailItem(updated);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: WorkflowResponse) => {
    if (!window.confirm(`Delete workflow "${item.name}"?`)) return;
    try {
      await delete_workflow(item.id);
      setToast('Workflow deleted');
      if (detailItem?.id === item.id) navigate('/workflows');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: WorkflowResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      tier: item.tier,
      category: item.category,
      status: item.status,
      priority: item.priority,
      progress: item.progress,
      angular_screens: item.angular_screens,
      react_screens: item.react_screens,
      assignee: item.assignee || '',
    });
  };
  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'category', header: 'Category', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress', header: 'Progress', render: (v) => (
      <div className="progress-bar">
        <div className="progress-track"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span className="progress-label">{v}%</span>
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: (v) => v || '—' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  if (detailItem || detailLoading) {
    if (detailLoading) return <div className="loading">Loading workflow...</div>;
    if (!detailItem) return null;
    return (
      <div className="detail-page">
        <div className="detail-header">
          <h1 className="detail-title">{detailItem.name}</h1>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/workflows')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailItem)}>Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.status}`}>{detailItem.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Tier</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.tier}`}>{detailItem.tier.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Category</div>
              <div className="detail-value" style={{ textTransform: 'capitalize' }}>{detailItem.category}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Priority</div>
              <div className="detail-value">{detailItem.priority}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div className="progress-bar">
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${detailItem.progress}%` }} /></div>
                  <span className="progress-label">{detailItem.progress}%</span>
                </div>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{detailItem.assignee || '—'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Angular Screens</div>
              <div className="detail-value">{detailItem.angular_screens}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">React Screens</div>
              <div className="detail-value">{detailItem.react_screens}</div>
            </div>
            <div className="detail-field detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{detailItem.description || '—'}</div>
            </div>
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
                <h2 className="modal-title">Edit Workflow</h2>
                <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={editForm.name || ''} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tier</label>
                    <select className="form-select" value={editForm.tier || ''} onChange={(e) => setEditForm({ ...editForm, tier: e.target.value as WorkflowUpdate['tier'] })}>
                      {WORKFLOW_TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value as WorkflowUpdate['category'] })}>
                      {WORKFLOW_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WorkflowUpdate['status'] })}>
                      {WORKFLOW_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority (1-100)</label>
                    <input className="form-input" type="number" min="1" max="100" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Progress (0-100)</label>
                    <input className="form-input" type="number" min="0" max="100" value={editForm.progress ?? ''} onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Angular Screens</label>
                    <input className="form-input" type="number" min="0" value={editForm.angular_screens ?? ''} onChange={(e) => setEditForm({ ...editForm, angular_screens: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">React Screens</label>
                    <input className="form-input" type="number" min="0" value={editForm.react_screens ?? ''} onChange={(e) => setEditForm({ ...editForm, react_screens: Number(e.target.value) })} />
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
        <h1 className="page-title">Workflows</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Workflow</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search workflows..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as WorkflowListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {WORKFLOW_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.tier || ''} onChange={(e) => setFilters({ ...filters, tier: e.target.value as WorkflowListParams['tier'] || undefined, page: 1 })}>
          <option value="">All Tiers</option>
          {WORKFLOW_TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.category || ''} onChange={(e) => setFilters({ ...filters, category: e.target.value as WorkflowListParams['category'] || undefined, page: 1 })}>
          <option value="">All Categories</option>
          {WORKFLOW_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading workflows...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>No workflows found</h3>
          <p>Create your first workflow to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Workflow</button>
        </div>
      ) : (
        <>
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/workflows/${row.id}`)}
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
              <h2 className="modal-title">Create Workflow</h2>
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
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tier *</label>
                  <select className="form-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value as WorkflowCreate['tier'] })}>
                    {WORKFLOW_TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as WorkflowCreate['category'] })}>
                    {WORKFLOW_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority (1-100)</label>
                  <input className="form-input" type="number" min="1" max="100" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Screens</label>
                  <input className="form-input" type="number" min="0" value={form.angular_screens || ''} onChange={(e) => setForm({ ...form, angular_screens: Number(e.target.value) || undefined })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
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
              <h2 className="modal-title">Edit Workflow</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tier</label>
                  <select className="form-select" value={editForm.tier || ''} onChange={(e) => setEditForm({ ...editForm, tier: e.target.value as WorkflowUpdate['tier'] })}>
                    {WORKFLOW_TIER_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value as WorkflowUpdate['category'] })}>
                    {WORKFLOW_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as WorkflowUpdate['status'] })}>
                    {WORKFLOW_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority (1-100)</label>
                  <input className="form-input" type="number" min="1" max="100" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Progress (0-100)</label>
                  <input className="form-input" type="number" min="0" max="100" value={editForm.progress ?? ''} onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Screens</label>
                  <input className="form-input" type="number" min="0" value={editForm.angular_screens ?? ''} onChange={(e) => setEditForm({ ...editForm, angular_screens: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Screens</label>
                  <input className="form-input" type="number" min="0" value={editForm.react_screens ?? ''} onChange={(e) => setEditForm({ ...editForm, react_screens: Number(e.target.value) })} />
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