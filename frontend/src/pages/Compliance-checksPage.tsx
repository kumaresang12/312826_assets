import { useState, useEffect } from 'react';
import { get_compliance_checks, create_compliance_check, update_compliance_check, get_services } from '../api-client';
import { COMPLIANCE_CHECK_STATUS_OPTIONS, COMPLIANCE_CHECK_TYPE_OPTIONS } from '../types';
import type { ComplianceCheckResponse, ComplianceCheckRequest, ComplianceChecksListParams, ServiceResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComplianceChecksPage() {
  const [checks, setChecks] = useState<ComplianceCheckResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editCheck, setEditCheck] = useState<ComplianceCheckResponse | null>(null);
  const [filters, setFilters] = useState<ComplianceChecksListParams>({});

  const [form, setForm] = useState<ComplianceCheckRequest>({
    service_id: '',
    check_type: 'security',
    assignee: '',
    due_date: '',
    notes: ''
  });

  useEffect(() => {
    loadChecks(filters);
    loadServices();
  }, [filters]);

  const loadChecks = async (params: ComplianceChecksListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_compliance_checks(params);
      setChecks(data.checks);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const data = await get_services();
      setServices(data.services);
    } catch (err) {
      console.error('Failed to load services:', err);
    }
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service?.name || serviceId;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCheck = await create_compliance_check(form);
      setChecks([...checks, newCheck]);
      setShowCreateModal(false);
      resetForm();
      setToast('Compliance check created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCheck) return;
    try {
      const updated = await update_compliance_check(editCheck.id, form);
      setChecks(checks.map(c => c.id === editCheck.id ? updated : c));
      setEditCheck(null);
      resetForm();
      setToast('Compliance check updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      service_id: '',
      check_type: 'security',
      assignee: '',
      due_date: '',
      notes: ''
    });
  };

  const openEditModal = (check: ComplianceCheckResponse) => {
    setEditCheck(check);
    setForm({
      service_id: check.service_id,
      check_type: check.check_type,
      assignee: check.assignee || '',
      due_date: check.due_date || '',
      notes: check.notes || ''
    });
  };

  const isOverdue = (dueDate: string | undefined) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  const columns: Column<ComplianceCheckResponse>[] = [
    { key: 'check_type', header: 'Type' },
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'assignee', header: 'Assignee' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, row) => {
        if (!value) return 'N/A';
        const dateStr = new Date(String(value)).toLocaleDateString();
        return (
          <span className={isOverdue(row.due_date) ? 'overdue' : ''}>
            {dateStr}
          </span>
        );
      }
    },
    {
      key: 'completed_date',
      header: 'Completed',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading compliance checks...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Checks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Check
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {COMPLIANCE_CHECK_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`status-${status}`}
                  checked={filters.status?.includes(status) || false}
                  onChange={(e) => {
                    const currentStatus = filters.status || [];
                    const newStatus = e.target.checked
                      ? [...currentStatus, status]
                      : currentStatus.filter(s => s !== status);
                    setFilters({ ...filters, status: newStatus });
                  }}
                />
                <label htmlFor={`status-${status}`}>{status}</label>
              </div>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Check Type</label>
          <div className="checkbox-group">
            {COMPLIANCE_CHECK_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`type-${type}`}
                  checked={filters.check_type?.includes(type) || false}
                  onChange={(e) => {
                    const currentTypes = filters.check_type || [];
                    const newTypes = e.target.checked
                      ? [...currentTypes, type]
                      : currentTypes.filter(t => t !== type);
                    setFilters({ ...filters, check_type: newTypes });
                  }}
                />
                <label htmlFor={`type-${type}`}>{type}</label>
              </div>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Service</label>
          <select
            className="form-select"
            value={filters.service_id || ''}
            onChange={(e) => setFilters({ ...filters, service_id: e.target.value })}
          >
            <option value="">All</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={() => loadChecks(filters)}>
          Refresh
        </button>
      </div>

      <div className="card">
        <DataTable data={checks} columns={columns} />
      </div>

      {(showCreateModal || editCheck) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editCheck ? 'Edit Compliance Check' : 'Create Compliance Check'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditCheck(null);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={editCheck ? handleEdit : handleCreate} className="form">
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  value={form.service_id}
                  onChange={(e) => setForm({ ...form, service_id: e.target.value })}
                  required
                >
                  <option value="">Select a service</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>{service.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Check Type *</label>
                <select
                  className="form-select"
                  value={form.check_type}
                  onChange={(e) => setForm({ ...form, check_type: e.target.value as any })}
                  required
                >
                  {COMPLIANCE_CHECK_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false);
                  setEditCheck(null);
                  resetForm();
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editCheck ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}