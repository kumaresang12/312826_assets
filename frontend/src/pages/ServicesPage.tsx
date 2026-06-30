import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams } from '../types';
import { SERVICE_STATUS_OPTIONS, AVAILABILITY_ZONE_OPTIONS } from '../types';
export default function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [form, setForm] = useState<ServiceCreate>({
    name: '',
    cluster_arn: '',
    task_definition_arn: '',
    desired_count: 1,
    min_tasks: 3,
    max_tasks: 9,
    cpu_threshold: 70,
    memory_threshold: 80,
    health_check_path: '/health',
    port: 8080,
    availability_zones: []
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ServiceListParams) => {
    try {
      setLoading(true);
      setError(null);
      const res = await list_services({ ...params, page, page_size: pageSize });
      setServices(res.items);
      setTotal(res.total);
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
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(t);
  };
  const handleFilterChange = (key: keyof ServiceListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreateModal = () => {
    setEditingService(null);
    setForm({
      name: '',
      cluster_arn: '',
      task_definition_arn: '',
      desired_count: 1,
      min_tasks: 3,
      max_tasks: 9,
      cpu_threshold: 70,
      memory_threshold: 80,
      health_check_path: '/health',
      port: 8080,
      availability_zones: []
    });
    setShowModal(true);
  };
  const openEditModal = (svc: ServiceResponse) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      cluster_arn: svc.cluster_arn,
      task_definition_arn: svc.task_definition_arn,
      desired_count: svc.desired_count,
      min_tasks: svc.min_tasks,
      max_tasks: svc.max_tasks,
      cpu_threshold: svc.cpu_threshold,
      memory_threshold: svc.memory_threshold,
      health_check_path: svc.health_check_path,
      port: svc.port,
      availability_zones: svc.availability_zones as typeof form.availability_zones
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingService) {
        const updateData: ServiceUpdate = {
          task_definition_arn: form.task_definition_arn,
          desired_count: form.desired_count,
          min_tasks: form.min_tasks,
          max_tasks: form.max_tasks,
          cpu_threshold: form.cpu_threshold,
          memory_threshold: form.memory_threshold,
          health_check_path: form.health_check_path,
          port: form.port
        };
        const updated = await update_service(editingService.id, updateData);
        setServices(svcs => svcs.map(s => s.id === updated.id ? updated : s));
        setToast('Service updated successfully');
      } else {
        const created = await create_service(form);
        setServices(svcs => [created, ...svcs]);
        setToast('Service created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (svc: ServiceResponse) => {
    if (!window.confirm(`Delete service "${svc.name}"?`)) return;
    try {
      await delete_service(svc.id);
      setServices(svcs => svcs.filter(s => s.id !== svc.id));
      setToast('Service deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleZoneToggle = (zone: typeof AVAILABILITY_ZONE_OPTIONS[number]) => {
    setForm(f => {
      const zones = f.availability_zones || [];
      if (zones.includes(zone)) {
        return { ...f, availability_zones: zones.filter(z => z !== zone) };
      }
      return { ...f, availability_zones: [...zones, zone] };
    });
  };
  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status}</span>
    },
    {
      key: 'running_count',
      header: 'Tasks',
      render: (_, row) => `${row.running_count} / ${row.desired_count}`
    },
    { key: 'port', header: 'Port' },
    { key: 'cpu_threshold', header: 'CPU %', render: v => `${v}%` },
    { key: 'memory_threshold', header: 'Memory %', render: v => `${v}%` },
    {
      key: 'last_deployment_at',
      header: 'Last Deploy',
      render: v => v ? new Date(v as string).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/services/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Service</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {SERVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Availability Zone</label>
          <select
            className="filter-select"
            onChange={e => handleFilterChange('availability_zone', e.target.value)}
          >
            <option value="">All</option>
            {AVAILABILITY_ZONE_OPTIONS.map(z => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <>
            <DataTable data={services} columns={columns} keyExtractor={r => r.id} />
            <div className="pagination">
              <span className="pagination-info">
                Showing {services.length} of {total} services
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={page * pageSize >= total}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingService ? 'Edit Service' : 'Create Service'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    required
                    disabled={!!editingService}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cluster ARN <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.cluster_arn}
                    onChange={e => setForm(f => ({ ...f, cluster_arn: e.target.value }))}
                    required
                    disabled={!!editingService}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Task Definition ARN <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.task_definition_arn}
                    onChange={e => setForm(f => ({ ...f, task_definition_arn: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Desired Count <span className="required">*</span></label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.desired_count}
                    onChange={e => setForm(f => ({ ...f, desired_count: Number(e.target.value) }))}
                    min={1}
                    max={20}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Tasks</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.min_tasks}
                    onChange={e => setForm(f => ({ ...f, min_tasks: Number(e.target.value) }))}
                    min={1}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Tasks</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.max_tasks}
                    onChange={e => setForm(f => ({ ...f, max_tasks: Number(e.target.value) }))}
                    min={1}
                    max={20}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CPU Threshold (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.cpu_threshold}
                    onChange={e => setForm(f => ({ ...f, cpu_threshold: Number(e.target.value) }))}
                    min={10}
                    max={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Memory Threshold (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.memory_threshold}
                    onChange={e => setForm(f => ({ ...f, memory_threshold: Number(e.target.value) }))}
                    min={10}
                    max={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Health Check Path</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.health_check_path}
                    onChange={e => setForm(f => ({ ...f, health_check_path: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Port</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.port}
                    onChange={e => setForm(f => ({ ...f, port: Number(e.target.value) }))}
                    min={1}
                    max={65535}
                  />
                </div>
                {!editingService && (
                  <div className="form-group">
                    <label className="form-label">Availability Zones</label>
                    <div className="form-checkbox-group">
                      {AVAILABILITY_ZONE_OPTIONS.map(z => (
                        <label key={z} className="form-checkbox-label">
                          <input
                            type="checkbox"
                            checked={form.availability_zones?.includes(z) || false}
                            onChange={() => handleZoneToggle(z)}
                          />
                          {z}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingService ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}