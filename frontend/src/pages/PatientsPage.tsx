import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_patients, create_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientRequest, PatientListParams } from '../types';
import { PATIENT_GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    phone: '',
    email: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: PatientListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_patients(params);
      setPatients(response.patients);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, form);
        setPatients(patients.map(p => p.id === updated.id ? updated : p));
        setToast('Patient updated successfully');
      } else {
        const created = await create_patient(form);
        setPatients([...patients, created]);
        setToast('Patient created successfully');
      }
      setShowModal(false);
      setEditingPatient(null);
      setForm({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'male',
        phone: '',
        email: '',
        status: 'active'
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      insurance_number: patient.insurance_number,
      status: patient.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      setPatients(patients.filter(p => p.id !== id));
      setToast('Patient deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN', render: (value) => <span className="monospace">{value}</span> },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'date_of_birth', header: 'Date of Birth' },
    { key: 'gender', header: 'Gender', render: (value) => <span className="status-pill">{value}</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (value) => <span className={`status-pill status-${value}`}>{value}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary btn-sm">Edit</button>
          <button onClick={() => handleDelete(row.id)} className="btn btn-secondary btn-sm">Delete</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <p className="page-subtitle">Manage patient records</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name, MRN, or phone"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {PATIENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          Add Patient
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading patients...</div>
      ) : (
        <DataTable data={patients} columns={columns} />
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPatient ? 'Edit Patient' : 'Add Patient'}</h2>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.date_of_birth}
                      onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender *</label>
                    <select
                      className="form-select"
                      required
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
                    >
                      {PATIENT_GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.address || ''}
                      onChange={(e) => setForm({ ...form, address: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact_name || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.emergency_contact_phone || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.insurance_number || ''}
                      onChange={(e) => setForm({ ...form, insurance_number: e.target.value || undefined })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {PATIENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">{editingPatient ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}