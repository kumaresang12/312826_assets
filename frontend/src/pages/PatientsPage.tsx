import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_patients, create_patient, update_patient, validate_patient_duplicate } from '../api-client';
import type { PatientResponse, PatientListParams, CreatePatientRequest, UpdatePatientRequest } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreatePatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: ''
  });
  const [editForm, setEditForm] = useState<UpdatePatientRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<PatientResponse[]>([]);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const response = await get_patients(filters);
      setPatients(response.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_patient(createForm);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        phone: ''
      });
      setToast('Patient created successfully');
      loadPatients();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    
    try {
      await update_patient(selectedPatient.id, editForm);
      setShowEditModal(false);
      setSelectedPatient(null);
      setEditForm({});
      setToast('Patient updated successfully');
      loadPatients();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      city: patient.city,
      state: patient.state,
      zip_code: patient.zip_code,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider,
      insurance_policy_number: patient.insurance_policy_number,
      status: patient.status,
      version: patient.version
    });
    setShowEditModal(true);
  };

  const handleStatusChange = async (patient: PatientResponse, newStatus: 'active' | 'inactive' | 'discharged') => {
    try {
      await update_patient(patient.id, { status: newStatus, version: patient.version });
      setToast('Status updated successfully');
      loadPatients();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const checkDuplicates = async (form: CreatePatientRequest) => {
    if (!form.first_name || !form.last_name || !form.date_of_birth) return;
    
    try {
      const result = await validate_patient_duplicate({
        first_name: form.first_name,
        last_name: form.last_name,
        date_of_birth: form.date_of_birth,
        phone: form.phone
      });
      
      if (result.has_duplicates) {
        setDuplicates(result.potential_matches);
        setShowDuplicateWarning(true);
      } else {
        setShowDuplicateWarning(false);
        setDuplicates([]);
      }
    } catch (error) {
      console.error('Duplicate validation failed:', error);
    }
  };

  const handleCreateFormChange = (field: keyof CreatePatientRequest, value: string) => {
    const newForm = { ...createForm, [field]: value };
    setCreateForm(newForm);
    
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => checkDuplicates(newForm), 500);
    setDebounceTimer(timer);
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as 'active' | 'inactive' | 'discharged')}
          className={`status-badge status-${value}`}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {PATIENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'updated_at', header: 'Last Updated', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Register Patient
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search patients..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as 'active' | 'inactive' | 'discharged' || undefined })}
          >
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button onClick={loadPatients} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        emptyMessage="No patients found."
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Register New Patient</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                {showDuplicateWarning && (
                  <div className="card" style={{ background: 'var(--warning-light)', marginBottom: '1rem' }}>
                    <div className="card-body">
                      <h4>Potential Duplicates Found</h4>
                      <p>Found {duplicates.length} similar patient(s):</p>
                      <ul>
                        {duplicates.map(dup => (
                          <li key={dup.id}>{dup.first_name} {dup.last_name} - {dup.mrn}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => handleCreateFormChange('first_name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => handleCreateFormChange('last_name', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.middle_name || ''}
                      onChange={(e) => handleCreateFormChange('middle_name', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.date_of_birth}
                      onChange={(e) => handleCreateFormChange('date_of_birth', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender *</label>
                    <select
                      className="form-select"
                      value={createForm.gender}
                      onChange={(e) => handleCreateFormChange('gender', e.target.value)}
                      required
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone}
                      onChange={(e) => handleCreateFormChange('phone', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email || ''}
                      onChange={(e) => handleCreateFormChange('email', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.address || ''}
                      onChange={(e) => handleCreateFormChange('address', e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedPatient && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as 'active' | 'inactive' | 'discharged' })}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}