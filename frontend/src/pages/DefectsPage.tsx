import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_applications } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectSeverity, DefectStatus, ApplicationResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const severityColors: Record<DefectSeverity, string> = {
  critical: 'pill-red',
  high: 'pill-orange',
  medium: 'pill-yellow',
  low: 'pill-gray',
};
const statusColors: Record<DefectStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray',
};
export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as DefectStatus | null;
  const initialSeverity = searchParams.get('severity') as DefectSeverity | null;
  const [filters, setFilters] = useState<DefectListParams>({
    status: initialStatus || undefined,
    severity: initialSeverity || undefined,
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [formData, setFormData] = useState<DefectCreate>({ application_id: '', title: '', severity: 'medium' });
  const [editData, setEditData] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApplications = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApplications();
  }, []);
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
      await create_defect(formData);
      setShowCreate(false);
      setFormData({ application_id: '', title: '', severity: 'medium' });
      setToast('Defect created successfully');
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
      await update_defect(editItem.id, editData);
      setEditItem(null);
      setToast('Defect updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm(`Delete defect "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      setToast('Defect deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setEditData({
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to || '',
      resolution_notes: item.resolution_notes || '',
    });
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${severityColors[v as DefectSeverity]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as DefectStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'reported_by', header: 'Reported By', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search defects..."
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.application_id || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, application_id: e.target.value || undefined })); }}
        >
          <option value="">All Applications</option>
          {applications.map((app) => (
            <option key={app.id} value={app.id}>{app.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, severity: e.target.value as DefectSeverity || undefined })); }}
        >
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as DefectStatus || undefined })); }}
        >
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading defects...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No defects found</div>
            <div className="empty-state-text">No defects match your current filters</div>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Defect</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/defects/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">Showing {items.length} of {total} defects</div>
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
              <h2 className="modal-title">Add Defect</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Application <span className="required">*</span></label>
                <select className="form-select" value={formData.application_id} onChange={(e) => setFormData({ ...formData, application_id: e.target.value })}>
                  <option value="">Select application</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>{app.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={formData.severity} onChange={(e) => setFormData({ ...formData, severity: e.target.value as DefectSeverity })}>
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={formData.reported_by || ''} onChange={(e) => setFormData({ ...formData, reported_by: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !formData.application_id || !formData.title} onClick={handleCreate}>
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
              <h2 className="modal-title">Edit Defect</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editData.title || ''} onChange={(e) => setEditData({ ...editData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={editData.severity || 'medium'} onChange={(e) => setEditData({ ...editData, severity: e.target.value as DefectSeverity })}>
                  {DEFECT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editData.status || 'open'} onChange={(e) => setEditData({ ...editData, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editData.assigned_to || ''} onChange={(e) => setEditData({ ...editData, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editData.resolution_notes || ''} onChange={(e) => setEditData({ ...editData, resolution_notes: e.target.value })} />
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