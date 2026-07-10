import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import type { RegistrationResponse, RegistrationListParams, RegistrationCreateRequest, RegistrationUpdateRequest } from '../types'
import { get_registrations, create_registration, update_registration, approve_registration, reject_registration, get_programs } from '../api-client'
import { REGISTRATION_STATUS_OPTIONS, SORT_BY_OPTIONS, ORDER_OPTIONS, EDUCATION_LEVEL_OPTIONS } from '../types'

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRegistration, setEditingRegistration] = useState<RegistrationResponse | null>(null);
  const [filters, setFilters] = useState<RegistrationListParams>({});
  const [createForm, setCreateForm] = useState<RegistrationCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: ''
  });
  const [editForm, setEditForm] = useState<RegistrationUpdateRequest | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    loadPrograms();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_registrations(filters);
      setRegistrations(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPrograms = async () => {
    try {
      const response = await get_programs({ active: true });
      setPrograms(response.data);
    } catch (error) {
      console.error('Failed to load programs:', error);
    }
  };

  const handleCreate = async () => {
    try {
      const newRegistration = await create_registration(createForm);
      setRegistrations([newRegistration, ...registrations]);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: ''
      });
      setToast('Registration created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (registration: RegistrationResponse) => {
    setEditingRegistration(registration);
    setEditForm({
      first_name: registration.first_name,
      last_name: registration.last_name,
      phone: registration.phone,
      address: registration.address || '',
      city: registration.city || '',
      state: registration.state || '',
      postal_code: registration.postal_code || '',
      country: registration.country || '',
      education_level: registration.education_level || undefined,
      previous_institution: registration.previous_institution || '',
      gpa: registration.gpa || undefined,
      program_id: registration.program_id || '',
      interests: registration.interests || [],
      career_goals: registration.career_goals || '',
      work_experience: registration.work_experience || ''
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingRegistration || !editForm) return;
    try {
      const updatedRegistration = await update_registration(editingRegistration.id, editForm);
      setRegistrations(registrations.map(r => r.id === editingRegistration.id ? updatedRegistration : r));
      setShowEditModal(false);
      setEditingRegistration(null);
      setEditForm(null);
      setToast('Registration updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      setActionLoading(id);
      const updatedRegistration = await approve_registration(id, { notes: '' });
      setRegistrations(registrations.map(r => r.id === id ? updatedRegistration : r));
      setToast('Registration approved');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Please provide a reason for rejection:');
    if (!reason) return;
    
    try {
      setActionLoading(id);
      const updatedRegistration = await reject_registration(id, { reason, notes: '' });
      setRegistrations(registrations.map(r => r.id === id ? updatedRegistration : r));
      setToast('Registration rejected');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const columns: Column<RegistrationResponse>[] = [
    {
      key: 'registration_number',
      header: 'Registration #',
    },
    {
      key: 'first_name',
      header: 'Full Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    {
      key: 'email',
      header: 'Email',
    },
    {
      key: 'program',
      header: 'Program',
      render: (_, row) => row.program?.name || 'Not selected'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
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
        <div className="actions-cell">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          {row.status === 'pending' && (
            <>
              <button
                className="btn btn-success btn-sm"
                onClick={() => handleApprove(row.id)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button
                className="btn btn-error btn-sm"
                onClick={() => handleReject(row.id)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Rejecting...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <p className="page-description">Manage student registrations and applications</p>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {REGISTRATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Program</label>
            <select
              className="form-select"
              value={filters.program_id || ''}
              onChange={(e) => setFilters({ ...filters, program_id: e.target.value })}
            >
              <option value="">All Programs</option>
              {programs.map(program => (
                <option key={program.id} value={program.id}>{program.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Sort By</label>
            <select
              className="form-select"
              value={filters.sort_by || 'created_at'}
              onChange={(e) => setFilters({ ...filters, sort_by: e.target.value as any })}
            >
              {SORT_BY_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Order</label>
            <select
              className="form-select"
              value={filters.order || 'desc'}
              onChange={(e) => setFilters({ ...filters, order: e.target.value as any })}
            >
              {ORDER_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">&nbsp;</label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Registration
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Registrations</h2>
          <button
            className="btn btn-secondary"
            onClick={loadData}
          >
            Refresh
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={registrations}
            columns={columns}
            loading={loading}
            emptyMessage="No registrations found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Registration</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Education Level</label>
                  <select
                    className="form-select"
                    value={createForm.education_level || ''}
                    onChange={(e) => setCreateForm({ ...createForm, education_level: e.target.value as any })}
                  >
                    <option value="">Select level</option>
                    {EDUCATION_LEVEL_OPTIONS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Registration
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Registration</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-grid form-grid-2">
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
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Education Level</label>
                  <select
                    className="form-select"
                    value={editForm.education_level || ''}
                    onChange={(e) => setEditForm({ ...editForm, education_level: e.target.value as any })}
                  >
                    <option value="">Select level</option>
                    {EDUCATION_LEVEL_OPTIONS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <select
                    className="form-select"
                    value={editForm.program_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, program_id: e.target.value })}
                  >
                    <option value="">Select program</option>
                    {programs.map(program => (
                      <option key={program.id} value={program.id}>{program.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4"
                    className="form-input"
                    value={editForm.gpa || ''}
                    onChange={(e) => setEditForm({ ...editForm, gpa: Number(e.target.value) || undefined })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update Registration
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}