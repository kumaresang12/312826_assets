import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_patients, create_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientRequest, PatientListParams, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    middle_name: null,
    date_of_birth: '',
    gender: null,
    phone: '',
    email: '',
    address_line1: null,
    address_line2: null,
    city: null,
    state: null,
    zip_code: null,
    insurance_carrier: null,
    insurance_policy_number: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    emergency_contact_relationship: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadPatients(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPatients = async (params: PatientListParams) => {
    try {
      setLoading(true);
      const response = await get_patients({ ...params, page, page_size: 20 });
      setPatients(response.patients);
      setTotal(response.total);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
      setPage(1);
    }, 300));
  };

  const handleInsuranceFilter = (value: string) => {
    setFilters({ ...filters, insurance_carrier: value || undefined });
    setPage(1);
  };

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newPatient = await create_patient(form);
      setPatients([newPatient, ...patients.slice(0, 19)]);
      setTotal(total + 1);
      setShowCreateModal(false);
      resetForm();
      setToast('Patient created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient) return;
    
    try {
      setSubmitting(true);
      const updatedPatient = await update_patient(editingPatient.id, form);
      setPatients(patients.map(p => p.id === editingPatient.id ? updatedPatient : p));
      setShowEditModal(false);
      setEditingPatient(null);
      resetForm();
      setToast('Patient updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address_line1: patient.address_line1,
      address_line2: patient.address_line2,
      city: patient.city,
      state: patient.state,
      zip_code: patient.zip_code,
      insurance_carrier: patient.insurance_carrier,
      insurance_policy_number: patient.insurance_policy_number,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      emergency_contact_relationship: patient.emergency_contact_relationship,
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      middle_name: null,
      date_of_birth: '',
      gender: null,
      phone: '',
      email: '',
      address_line1: null,
      address_line2: null,
      city: null,
      state: null,
      zip_code: null,
      insurance_carrier: null,
      insurance_policy_number: null,
      emergency_contact_name: null,
      emergency_contact_phone: null,
      emergency_contact_relationship: null,
    });
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { 
      key: 'first_name', 
      header: 'Name',
      render: (_, patient) => `${patient.first_name} ${patient.last_name}`
    },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'insurance_carrier', header: 'Insurance Carrier' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, patient) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(patient)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/patients/${patient.id}`)}
          >
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input 
            type="text"
            className="form-input"
            placeholder="Search patients..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Insurance Carrier</label>
          <select 
            className="form-select"
            onChange={(e) => handleInsuranceFilter(e.target.value)}
          >
            <option value="">All carriers</option>
            <option value="Aetna">Aetna</option>
            <option value="Blue Cross">Blue Cross</option>
            <option value="Cigna">Cigna</option>
            <option value="UnitedHealth">UnitedHealth</option>
          </select>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Patient
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Patients</h2>
        </div>
        <div className="card-body">
          <DataTable 
            data={patients}
            columns={columns}
            loading={loading}
            emptyMessage="No patients found"
          />
          
          {total > 20 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, total)} of {total} patients
              </div>
              <div className="pagination-controls">
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  disabled={page * 20 >= total}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setEditingPatient(null);
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {showCreateModal ? 'New Patient' : 'Edit Patient'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingPatient(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreatePatient : handleEditPatient}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.middle_name || ''}
                    onChange={(e) => setForm({ ...form, middle_name: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select 
                    className="form-select"
                    value={form.gender || ''}
                    onChange={(e) => setForm({ ...form, gender: (e.target.value as Gender) || null })}
                  >
                    <option value="">Select gender</option>
                    {GENDER_OPTIONS.map(option => (
                      <option key={option} value={option}>
                        {option === 'prefer_not_to_say' ? 'Prefer not to say' : 
                         option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Carrier</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={form.insurance_carrier || ''}
                    onChange={(e) => setForm({ ...form, insurance_carrier: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setEditingPatient(null);
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (showCreateModal ? 'Create Patient' : 'Update Patient')}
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