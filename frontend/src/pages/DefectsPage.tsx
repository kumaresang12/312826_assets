import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, get_defect, list_workflows } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, WorkflowResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DefectsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    severity: searchParams.get('severity') as DefectListParams['severity'] || undefined,
    status: searchParams.get('status') as DefectListParams['status'] || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [detailItem, setDetailItem] = useState<DefectResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState<DefectCreate>({ title: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadWorkflows();
  }, []);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailItem(null);
      loadData();
    }
  }, [id, filters]);
  const loadWorkflows = async () => {
    try {
      const res = await list_workflows({ page_size: 100 });
      setWorkflows(res.items);
    } catch (e) {
      console.error('Failed to load workflows', e);
    }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_defects(filters);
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
  const loadDetail = async (defectId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_defect(defectId);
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
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', severity: 'medium' });
      setToast('Defect created');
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
      const updated = await update_defect(editItem.id, editForm);
      setEditItem(null);
      setToast('Defect updated');
      if (detailItem?.id === updated.id) setDetailItem(updated);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm(`Delete defect "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      setToast('Defect deleted');
      if (detailItem?.id === item.id) navigate('/defects');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      status: item.status,
      workflow_id: item.workflow_id || undefined,
      steps_to_reproduce: item.steps_to_reproduce || '',
      expected_behavior: item.expected_behavior || '',
      actual_behavior: item.actual_behavior || '',
      resolution: item.resolution || '',
      assignee: item.assignee || '',
    });
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'workflow_name', header: 'Workflow', render: (v) => v || '—' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  if (detailItem || detailLoading) {
    if (detailLoading) return <div className="loading">Loading defect...</div>;
    if (!detailItem) return null;
    return (
      <div className="detail-page">
        <div className="detail-header">
          <div>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{detailItem.defect_number}</span>
            <h1 className="detail-title">{detailItem.title}</h1>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/defects')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailItem)}>Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Severity</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.severity}`}>{detailItem.severity}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${detailItem.status}`}>{detailItem.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Workflow</div>
              <div className="detail-value">
                {detailItem.workflow_id ? (
                  <span className="link" onClick={() => navigate(`/workflows/${detailItem.workflow_id}`)}>{detailItem.workflow_name}</span>
                ) : '—'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{detailItem.assignee || '—'}</div>
            </div>
            <div className="detail-field detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{detailItem.description || '—'}</div>
            </div>
            <div className="detail-field detail-full">
              <div className="detail-label">Steps to Reproduce</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{detailItem.steps_to_reproduce || '—'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Expected Behavior</div>
              <div className="detail-value">{detailItem.expected_behavior || '—'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Actual Behavior</div>
              <div className="detail-value">{detailItem.actual_behavior || '—'}</div>
            </div>
            <div className="detail-field detail-full">
              <div className="detail-label">Resolution</div>
              <div className="detail-value">{detailItem.resolution || '—'}</div>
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
                <h2 className="modal-title">Edit Defect</h2>
                <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Severity</label>
                    <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectUpdate['severity'] })}>
                      {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectUpdate['status'] })}>
                      {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Workflow</label>
                    <select className="form-select" value={editForm.workflow_id || ''} onChange={(e) => setEditForm({ ...editForm, workflow_id: e.target.value || undefined })}>
                      <option value="">None</option>
                      {workflows.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={(e) => setEditForm({ ...editForm, steps_to_reproduce: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Expected Behavior</label>
                    <input className="form-input" value={editForm.expected_behavior || ''} onChange={(e) => setEditForm({ ...editForm, expected_behavior: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Behavior</label>
                    <input className="form-input" value={editForm.actual_behavior || ''} onChange={(e) => setEditForm({ ...editForm, actual_behavior: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea className="form-textarea" value={editForm.resolution || ''} onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })} />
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
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search defects..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters({ ...filters, severity: e.target.value as DefectListParams['severity'] || undefined, page: 1 })}>
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as DefectListParams['status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading defects...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h3>No defects found</h3>
          <p>Create your first defect to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Defect</button>
        </div>
      ) : (
        <>
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/defects/${row.id}`)}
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
              <h2 className="modal-title">Create Defect</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity *</label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectCreate['severity'] })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Workflow</label>
                  <select className="form-select" value={form.workflow_id || ''} onChange={(e) => setForm({ ...form, workflow_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {workflows.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={(e) => setForm({ ...form, steps_to_reproduce: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Expected Behavior</label>
                  <input className="form-input" value={form.expected_behavior || ''} onChange={(e) => setForm({ ...form, expected_behavior: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Behavior</label>
                  <input className="form-input" value={form.actual_behavior || ''} onChange={(e) => setForm({ ...form, actual_behavior: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.title}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectUpdate['severity'] })}>
                    {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectUpdate['status'] })}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Workflow</label>
                  <select className="form-select" value={editForm.workflow_id || ''} onChange={(e) => setEditForm({ ...editForm, workflow_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {workflows.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Steps to Reproduce</label>
                <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={(e) => setEditForm({ ...editForm, steps_to_reproduce: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Expected Behavior</label>
                  <input className="form-input" value={editForm.expected_behavior || ''} onChange={(e) => setEditForm({ ...editForm, expected_behavior: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Behavior</label>
                  <input className="form-input" value={editForm.actual_behavior || ''} onChange={(e) => setEditForm({ ...editForm, actual_behavior: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={editForm.resolution || ''} onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })} />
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