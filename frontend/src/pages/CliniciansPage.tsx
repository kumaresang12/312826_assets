import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_clinicians, create_clinician, update_clinician, delete_clinician } from '../api-client';
import type { ClinicianResponse, ClinicianCreateRequest, ClinicianUpdateRequest, ClinicianListParams } from '../types';
import { CLINICIAN_STATUS_OPTIONS } from '../types';

export default function CliniciansPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [clinicians, setClinicians] = useState<ClinicianResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedClinician, setSelectedClinician] = useState<ClinicianResponse | null>(null);
  const [createForm, setCreateForm] = useState<ClinicianCreateRequest>({
    first_name: '',
    last_name: '',
    specialization: '',
    license_number: '',
    phone: '',
    email: ''
  });
  const [editForm, setEditForm] = useState<ClinicianUpdateRequest | null>(null);
  const [filters, setFilters] = useState<ClinicianListParams>({
    specialization: searchParams.get('specialization') || '',
    status: searchParams.get('status') || ''
  });

  useEffect(() => {
    loadClinicians();
  }, [filters, searchParams]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadClinicians = async () => {
    try {
      setLoading(true);
      const data = await get_clinicians(filters);
      setClinicians(data.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newClinician = await create_clinician(createForm);
      setClinicians([...clinicians, newClinician]);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        specialization: '',
        license_number: '',
        phone: '',
        email: ''
      });
      setToast('Clinician created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinician || !editForm) return;
    try {
      const updatedClinician = await update_clinician(selectedClinician.id, editForm);
      setClinicians(clinicians.map(c => c.id === selectedClinician.id ? updatedClinician : c));
      setShowEditModal(false);
      setSelectedClinician(null);
      setEditForm(null);
      setToast('Clinician updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (clinician: ClinicianResponse) => {
    if (!window.confirm('Are you sure you want to delete this clinician?')) return;
    try {
      await delete_clinician(clinician.id);
      setClinicians(clinicians.filter(c => c.id !== clinician.id));
      setToast('Clinician deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (clinician: ClinicianResponse, newStatus: string) => {
    try {
      const updatedClinician = await update_clinician(clinician.id, { status: newStatus as 'active' | 'inactive' });
      setClinicians(clinicians.map(c => c.id === clinician.id ? updatedClinician : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (clinician: ClinicianResponse) => {
    setSelectedClinician(clinician);
    setEditForm({
      first_name: clinician.first_name,
      last_name: clinician.last_name,
      specialization: clinician.specialization,
      phone: clinician.phone,
      email: clinician.email,
      status: clinician.status
    });
    setShowEditModal(true);
  };

  const updateFilters = (newFilters: Partial<ClinicianListParams>) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);
    const params = new URLSearchParams();
    if (updated.specialization) params.set('specialization', updated.specialization);
    if (updated.status) params.set('status', updated.status);
    setSearchParams(params);
  };

  const columns: Column<ClinicianResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'license_number', header: 'License #' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className={`status-pill status-${String(value)}`}
        >
          {CLINICIAN_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/clinicians/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Clinicians</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Clinician
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Specialization</label>
          <input
            type="text"
            className="input"
            placeholder="Search specialization..."
            value={filters.specialization || ''}
            onChange={(e) => updateFilters({ specialization: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value })}
          >
            <option value="">All</option>
            {CLINICIAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => loadClinicians()}>
          Refresh
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable data={clinicians} columns={columns} loading={loading} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Clinician</h2>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.specialization}
                    onChange={(e) => setCreateForm({ ...createForm, specialization: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.license_number}
                    onChange={(e) => setCreateForm({ ...createForm, license_number: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Clinician
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Clinician</h2>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.specialization || ''}
                    onChange={(e) => setEditForm({ ...editForm, specialization: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {CLINICIAN_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Clinician
                </button>
              </div>
            </form>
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