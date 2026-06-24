import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, Priority } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const getStatusPill = (status: ApplicationStatus) => {
  const colors: Record<ApplicationStatus, string> = {
    pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow',
    hypercare: 'pill-orange', completed: 'pill-green'
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
const getPriorityPill = (priority: Priority) => {
  const colors: Record<Priority, string> = {
    low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red'
  };
  return <span className={`pill ${colors[priority]}`}>{priority}</span>;
};
const ApplicationsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    priority: undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [formData, setFormData] = useState<ApplicationCreate>({
    name: '', description: '', priority: 'medium', target_date: '', legacy_tech_stack: '', owner_name: ''
  });
  const [editFormData, setEditFormData] = useState<ApplicationUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setApplications(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters.status, filters.priority]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      loadData({ ...filters, search: value });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_application(formData);
      setShowModal(false);
      setFormData({ name: '', description: '', priority: 'medium', target_date: '', legacy_tech_stack: '', owner_name: '' });
      loadData(filters);
      setToast('Application created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_application(editItem.id, editFormData);
      setEditItem(null);
      loadData(filters);
      setToast('Application updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm(`Delete application "${item.name}"?`)) return;
    try {
      await delete_application(item.id);
      loadData(filters);
      setToast('Application deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setEditFormData({
      description: item.description,
      legacy_tech_stack: item.legacy_tech_stack || '',
      status: item.status,
      priority: item.priority,
      target_date: item.target_date,
      owner_name: item.owner_name || '',
      completion_percentage: item.completion_percentage
    });
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as Priority) },
    { key: 'target_date', header: 'Target Date' },
    { key: 'completion_percentage', header: 'Progress', render: (v) => (
      <div className="progress-wrapper">
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }} />
        </div>
        <span className="progress-label">{v}%</span>
      </div>
    )},
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search applications..."
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ApplicationStatus || undefined }))}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.priority || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as Priority || undefined }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={applications}
            columns={columns}
            onView={(item) => navigate(`/applications/${item.id}`)}
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Application</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name} onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-control" value={formData.description} onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Legacy Tech Stack</label>
                <input className="form-control" value={formData.legacy_tech_stack} onChange={(e) => setFormData(p => ({ ...p, legacy_tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-control" value={formData.priority} onChange={(e) => setFormData(p => ({ ...p, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Date</label>
                <input type="date" className="form-control" value={formData.target_date} onChange={(e) => setFormData(p => ({ ...p, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input className="form-control" value={formData.owner_name} onChange={(e) => setFormData(p => ({ ...p, owner_name: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Application</span>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name (read-only)</label>
                <input className="form-control" value={editItem.name} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-control" value={editFormData.description || ''} onChange={(e) => setEditFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Legacy Tech Stack</label>
                <input className="form-control" value={editFormData.legacy_tech_stack || ''} onChange={(e) => setEditFormData(p => ({ ...p, legacy_tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editFormData.status || ''} onChange={(e) => setEditFormData(p => ({ ...p, status: e.target.value as ApplicationStatus }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-control" value={editFormData.priority || ''} onChange={(e) => setEditFormData(p => ({ ...p, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Date</label>
                <input type="date" className="form-control" value={editFormData.target_date || ''} onChange={(e) => setEditFormData(p => ({ ...p, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input className="form-control" value={editFormData.owner_name || ''} onChange={(e) => setEditFormData(p => ({ ...p, owner_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Completion %</label>
                <input type="number" min="0" max="100" className="form-control" value={editFormData.completion_percentage ?? 0} onChange={(e) => setEditFormData(p => ({ ...p, completion_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default ApplicationsPage;