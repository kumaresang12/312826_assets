import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ApplicationStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  warranty: 'pill-purple',
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [formData, setFormData] = useState<ApplicationCreate>({ name: '', wave: 1 });
  const [editData, setEditData] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(formData);
      setShowCreate(false);
      setFormData({ name: '', wave: 1 });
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
      await update_application(editItem.id, editData);
      setEditItem(null);
      setToast('Application updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm(`Delete application "${item.name}"?`)) return;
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
    setEditData({
      name: item.name,
      description: item.description || '',
      wave: item.wave,
      owner: item.owner || '',
      repository_url: item.repository_url || '',
      status: item.status,
    });
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => <span className="wave-badge">Wave {String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as ApplicationStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'owner', header: 'Owner', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search applications..."
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as ApplicationStatus || undefined })); }}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined })); }}
        >
          <option value="">All Waves</option>
          {[1,2,3,4,5,6,7,8,9,10].map((w) => (
            <option key={w} value={w}>Wave {w}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No applications found</div>
            <div className="empty-state-text">Get started by adding your first application</div>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Application</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/applications/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">Showing {items.length} of {total} applications</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Application</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={formData.wave} onChange={(e) => setFormData({ ...formData, wave: Number(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8,9,10].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={formData.owner || ''} onChange={(e) => setFormData({ ...formData, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={formData.repository_url || ''} onChange={(e) => setFormData({ ...formData, repository_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !formData.name} onClick={handleCreate}>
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
                <input className="form-input" value={editData.name || ''} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={editData.wave || 1} onChange={(e) => setEditData({ ...editData, wave: Number(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8,9,10].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editData.owner || ''} onChange={(e) => setEditData({ ...editData, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editData.repository_url || ''} onChange={(e) => setEditData({ ...editData, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editData.status || 'pending'} onChange={(e) => setEditData({ ...editData, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}