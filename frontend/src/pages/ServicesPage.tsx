import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceStatus, Priority } from '../types';
import { SERVICE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ServiceResponse | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [teamDebounce, setTeamDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<ServiceCreate>({
    name: '',
    java_repository_url: '',
    team: '',
    priority: 'medium',
  });
  const [editFormData, setEditFormData] = useState<ServiceUpdate>({});
  const loadData = async (params: ServiceListParams) => {
    setLoading(true);
    try {
      const data = await list_services(params);
      setServices(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleTeamChange = (value: string) => {
    if (teamDebounce) clearTimeout(teamDebounce);
    setTeamDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, team: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    try {
      await create_service(formData);
      setToast('Service created successfully');
      setModalOpen(false);
      setFormData({ name: '', java_repository_url: '', team: '', priority: 'medium' });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_service(editItem.id, editFormData);
      setToast('Service updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: ServiceResponse) => {
    if (!window.confirm(`Delete service "${item.name}"?`)) return;
    try {
      await delete_service(item.id);
      setToast('Service deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ServiceResponse) => {
    setEditItem(item);
    setEditFormData({
      name: item.name,
      description: item.description,
      java_repository_url: item.java_repository_url,
      python_repository_url: item.python_repository_url,
      team: item.team,
      status: item.status,
      priority: item.priority,
      java_lines_of_code: item.java_lines_of_code,
      python_lines_of_code: item.python_lines_of_code,
      conversion_progress: item.conversion_progress,
      notes: item.notes,
    });
  };
  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'team', header: 'Team' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>,
    },
    {
      key: 'conversion_progress',
      header: 'Progress',
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="progress-bar" style={{ width: '80px' }}>
            <div className="progress-fill" style={{ width: `${v ?? 0}%` }}></div>
          </div>
          <span>{v ?? 0}%</span>
        </div>
      ),
    },
    { key: 'java_lines_of_code', header: 'Java LOC', render: (v) => v?.toLocaleString() ?? '-' },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (v) => new Date(String(v)).toLocaleDateString(),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Service</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ServiceStatus | undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {SERVICE_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by team..."
          onChange={(e) => handleTeamChange(e.target.value)}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={services}
              columns={columns}
              onView={(item) => navigate(`/services/${item.id}`)}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
            <div className="pagination">
              <span className="pagination-info">
                Showing {services.length} of {total} services
              </span>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '6px 12px' }}>
                  Page {filters.page} of {totalPages}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Service</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Java Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.java_repository_url}
                  onChange={(e) => setFormData((f) => ({ ...f, java_repository_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.python_repository_url || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, python_repository_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Team</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.team}
                  onChange={(e) => setFormData((f) => ({ ...f, team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={formData.priority}
                  onChange={(e) => setFormData((f) => ({ ...f, priority: e.target.value as Priority }))}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Lines of Code</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.java_lines_of_code || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, java_lines_of_code: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.name || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.description || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Java Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.java_repository_url || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, java_repository_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.python_repository_url || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, python_repository_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Team</label>
                <input
                  type="text"
                  className="form-input"
                  value={editFormData.team || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editFormData.status || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, status: e.target.value as ServiceStatus }))}
                >
                  {SERVICE_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editFormData.priority || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, priority: e.target.value as Priority }))}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Lines of Code</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.java_lines_of_code || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, java_lines_of_code: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Lines of Code</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.python_lines_of_code || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, python_lines_of_code: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Conversion Progress (%)</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="100"
                  value={editFormData.conversion_progress ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, conversion_progress: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'toast-error' : ''}`}>{toast}</div>}
    </div>
  );
}