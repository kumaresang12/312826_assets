import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { PatientResponse, PatientRequest, PatientListParams, AdmissionStatus } from '../types';
import { get_patients, create_patient, update_patient, delete_patient } from '../api-client';
import { GENDER_OPTIONS, ADMISSION_STATUS_OPTIONS } from '../types';

export default function PatientsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    middle_name: null,
    date_of_birth: '',
    gender: 'unknown',
    phone: null,
    email: null,
    address: null,
    emergency_contact_name: null,
    emergency_contact_phone: null,
    insurance_provider: null,
    insurance_policy_number: null,
  });

  const loadPatients = async (params: PatientListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_patients(params);
      setPatients(response.patients);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingPatient(null);
    setForm({
      first_name: '',
      last_name: '',
      middle_name: null,
      date_of_birth: '',
      gender: 'unknown',
      phone: null,
      email: null,
      address: null,
      emergency_contact_name: null,
      emergency_contact_phone: null,
      insurance_provider: null,
      insurance_policy_number: null,
    });
    setShowModal(true);
  };

  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider,
      insurance_policy_number: patient.insurance_policy_number,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, form);
        setPatients(patients.map(p => p.id === updated.id ? updated : p));
        setToast('Patient updated successfully');
      } else {
        const created = await create_patient(form);
        setPatients([created, ...patients]);
        setToast('Patient created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setPatients(patients.filter(p => p.id !== id));
      setToast('Patient deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'admitted': return 'badge-success';
      case 'discharged': return 'badge-secondary';
      case 'pending_discharge': return 'badge-warning';
      default: return 'badge-secondary';
    }
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { 
      key: 'date_of_birth', 
      header: 'Date of Birth',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'gender', 
      header: 'Gender',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'phone', header: 'Phone' },
    {
      key: 'admission_status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value).replace('_', ' ')}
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
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/patients/${row.id}`)}>
            Details
          </button>
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)}>
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Registry</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/verify')}>
            Verify Identity
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Register Patient
          </button>
          <button className="icon-btn" onClick={() => loadPatients(filters)}>
            🔄
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            placeholder="Search by name, MRN, or phone..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.admission_status || ''}
            onChange={(e) => setFilters({ ...filters, admission_status: (e.target.value as AdmissionStatus) || undefined })}
          >
            <option value="">All Statuses</option>
            {ADMISSION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.ward || ''}
            onChange={(e) => setFilters({ ...filters, ward: e.target.value || undefined })}
          >
            <option value="">All Wards</option>
            <option value="ICU">ICU</option>
            <option value="Medical">Medical</option>
            <option value="Surgical">Surgical</option>
            <option value="Emergency">Emergency</option>
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable 
          data={patients}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No patients found"
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Register New Patient'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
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
                    <label className="form-label">Gender *</label>
                    <select
                      className="form-select"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
                      required
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>
                          {gender.charAt(0).toUpperCase() + gender.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={(e) => setForm({ ...form, phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={form.email || ''}
                      onChange={(e) => setForm({ ...form, email: e.target.value || null })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value || null })}
                  />
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact_name || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.emergency_contact_phone || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_provider || ''}
                      onChange={(e) => setForm({ ...form, insurance_provider: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Policy Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_policy_number || ''}
                      onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value || null })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingPatient ? 'Update' : 'Create'}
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