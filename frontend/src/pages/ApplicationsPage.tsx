import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams } from '../types';
import { APPLICATION_STATUS_OPTIONS, APPLICATION_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ApplicationListParams['status']) || undefined,
    priority: (searchParams.get('priority') as ApplicationListParams['priority']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    name: '',
    priority: 'core',
    target_date: ''
  });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_applications(params);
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
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ name: '', priority: 'core', target_date: '' });
      setToast('Application created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_application(editItem.id, editForm);
      setEditItem(null);
      setEditForm({});
      setToast('Application updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(item.id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      priority: item.priority,
      status: item.status,
      java_version: item.java_version || '',
      target_python_version: item.target_python_version,
      estimated_loc: item.estimated_loc || undefined,
      team_size: item.team_size || undefined,
      target_date: item.target_date,
      owner_name: item.owner_name || '',
      owner_email: item.owner_email || '',
      migration_progress: item.migration_progress
    });
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'migration_progress', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }}></div>
        </div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'target_date', header: 'Target Date' },
    { key: 'owner_name', header: 'Owner', render: (v) => String(v || '-') }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search applications..."
            defaultValue={filters.search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ApplicationListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select
            className="filter-input"
            value={filters.priority || ''}
            onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value as ApplicationListParams['priority'] || undefined, page: 1 }))}
          >
            <option value="">All Priorities</option>
            {APPLICATION_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p style={{ color: 'var(--status-rolled-back)' }}>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/applications/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>✏️</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="page-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Application</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm(f => ({ ...f, priority: e.target.value as ApplicationCreate['priority'] }))}>
                    {APPLICATION_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Date</label>
                  <input type="date" className="form-input" value={form.target_date} onChange={(e) => setForm(f => ({ ...f, target_date: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Java Version</label>
                  <input className="form-input" value={form.java_version || ''} onChange={(e) => setForm(f => ({ ...f, java_version: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Python Version</label>
                  <input className="form-input" value={form.target_python_version || '3.11'} onChange={(e) => setForm(f => ({ ...f, target_python_version: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Estimated LOC</label>
                  <input type="number" className="form-input" value={form.estimated_loc || ''} onChange={(e) => setForm(f => ({ ...f, estimated_loc: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Team Size</label>
                  <input type="number" className="form-input" value={form.team_size || ''} onChange={(e) => setForm(f => ({ ...f, team_size: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Owner Name</label>
                  <input className="form-input" value={form.owner_name || ''} onChange={(e) => setForm(f => ({ ...f, owner_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Owner Email</label>
                  <input type="email" className="form-input" value={form.owner_email || ''} onChange={(e) => setForm(f => ({ ...f, owner_email: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.target_date}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm(f => ({ ...f, priority: e.target.value as ApplicationUpdate['priority'] }))}>
                    {APPLICATION_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value as ApplicationUpdate['status'] }))}>
                    {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Progress: {editForm.migration_progress}%</label>
                <input type="range" min="0" max="100" value={editForm.migration_progress || 0} onChange={(e) => setEditForm(f => ({ ...f, migration_progress: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Java Version</label>
                  <input className="form-input" value={editForm.java_version || ''} onChange={(e) => setEditForm(f => ({ ...f, java_version: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Python Version</label>
                  <input className="form-input" value={editForm.target_python_version || ''} onChange={(e) => setEditForm(f => ({ ...f, target_python_version: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm(f => ({ ...f, target_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Team Size</label>
                  <input type="number" className="form-input" value={editForm.team_size || ''} onChange={(e) => setEditForm(f => ({ ...f, team_size: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Owner Name</label>
                  <input className="form-input" value={editForm.owner_name || ''} onChange={(e) => setEditForm(f => ({ ...f, owner_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Owner Email</label>
                  <input type="email" className="form-input" value={editForm.owner_email || ''} onChange={(e) => setEditForm(f => ({ ...f, owner_email: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}