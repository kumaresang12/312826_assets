import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_services, get_migration_phases, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceRequest, ServiceListParams, MigrationPhaseResponse } from '../types';
import { SERVICE_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [phases, setPhases] = useState<MigrationPhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);
  const [form, setForm] = useState<ServiceRequest>({
    name: '',
    description: null,
    service_type: 'stateless',
    phase_id: '',
    migration_status: 'pending',
    legacy_component: null,
    target_framework: null,
    estimated_effort_days: null
  });
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: ServiceListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const [servicesData, phasesData] = await Promise.all([
        get_services(params),
        get_migration_phases({ page_size: 1000 })
      ]);
      setServices(servicesData.items);
      setPhases(phasesData.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    const timer = setTimeout(() => {
      loadData(filters);
    }, 300);
    setSearchDebounce(timer);
    return () => clearTimeout(timer);
  }, [filters]);

  const handleCreate = async () => {
    try {
      const newService = await create_service(form);
      setServices([...services, newService]);
      setShowModal(false);
      resetForm();
      setToast('Service created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingService) return;
    try {
      const updatedService = await update_service(editingService.id, form);
      setServices(services.map(s => s.id === editingService.id ? updatedService : s));
      setShowModal(false);
      setEditingService(null);
      setToast('Service updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      await delete_service(id);
      setServices(services.filter(s => s.id !== id));
      setToast('Service deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: null,
      service_type: 'stateless',
      phase_id: '',
      migration_status: 'pending',
      legacy_component: null,
      target_framework: null,
      estimated_effort_days: null
    });
  };

  const openCreateModal = () => {
    setEditingService(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (service: ServiceResponse) => {
    setEditingService(service);
    setForm({
      name: service.name,
      description: service.description,
      service_type: service.service_type,
      phase_id: service.phase_id,
      migration_status: service.migration_status,
      legacy_component: service.legacy_component,
      target_framework: service.target_framework,
      estimated_effort_days: service.estimated_effort_days
    });
    setShowModal(true);
  };

  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'service_type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'phase_name', header: 'Phase' },
    {
      key: 'migration_status',
      header: 'Migration Status',
      render: (value) => <span className={`badge badge-${value}`}>{value}</span>
    },
    { key: 'estimated_effort_days', header: 'Effort (Days)' },
    { key: 'deployment_count', header: 'Deployments' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/services/${row.id}`)}>
            View Details
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Service
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Service Type</label>
          <select
            className="form-control"
            value={filters.service_type || ''}
            onChange={(e) => setFilters({ ...filters, service_type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {SERVICE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Migration Status</label>
          <select
            className="form-control"
            value={filters.migration_status || ''}
            onChange={(e) => setFilters({ ...filters, migration_status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {MIGRATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Phase</label>
          <select
            className="form-control"
            value={filters.phase_id || ''}
            onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined })}
          >
            <option value="">All</option>
            {phases.map(phase => (
              <option key={phase.id} value={phase.id}>{phase.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-control"
            placeholder="Search services..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable
        data={services}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No services found."
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingService ? 'Edit Service' : 'Create Service'}
              </h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Service Type *</label>
                  <select
                    className="form-control"
                    value={form.service_type}
                    onChange={(e) => setForm({ ...form, service_type: e.target.value as any })}
                  >
                    {SERVICE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Status *</label>
                  <select
                    className="form-control"
                    value={form.migration_status}
                    onChange={(e) => setForm({ ...form, migration_status: e.target.value as any })}
                  >
                    {MIGRATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phase *</label>
                <select
                  className="form-control"
                  value={form.phase_id}
                  onChange={(e) => setForm({ ...form, phase_id: e.target.value })}
                >
                  <option value="">Select a phase</option>
                  {phases.map(phase => (
                    <option key={phase.id} value={phase.id}>{phase.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Legacy Component</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.legacy_component || ''}
                  onChange={(e) => setForm({ ...form, legacy_component: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Framework</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.target_framework || ''}
                  onChange={(e) => setForm({ ...form, target_framework: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Effort (Days)</label>
                <input
                  type="number"
                  className="form-control"
                  value={form.estimated_effort_days || ''}
                  onChange={(e) => setForm({ ...form, estimated_effort_days: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editingService ? handleEdit : handleCreate}>
                {editingService ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}