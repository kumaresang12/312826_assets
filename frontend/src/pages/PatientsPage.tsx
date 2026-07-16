import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_patients, create_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientRequest, PatientListParams, AdmissionStatus, Department } from '../types';
import { GENDER_OPTIONS, ADMISSION_STATUS_OPTIONS, DEPARTMENT_OPTIONS } from '../types';

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({});
  const [form, setForm] = useState<PatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    admission_status: 'admitted'
  });

  const loadData = async (params: PatientListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_patients(params);
      setPatients(response.patients);
      setError(null);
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
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (field: keyof PatientListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPatient) {
        const updated = await update_patient(editingPatient.id, form);
        setPatients(prev => prev.map(p => p.id === updated.id ? updated : p));
        setToast('Patient updated successfully');
      } else {
        const created = await create_patient(form);
        setPatients(prev => [created, ...prev]);
        setToast('Patient created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditingPatient(null);
    setForm({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      gender: 'male',
      admission_status: 'admitted'
    });
    setShowModal(true);
  };

  const openEditModal = (patient: PatientResponse) => {
    setEditingPatient(patient);
    setForm({
      mrn: patient.mrn,
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name || '',
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_member_id: patient.insurance_member_id || '',
      admission_status: patient.admission_status,
      department: patient.department
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPatient(null);
  };

  const getInitials = (first: string, last: string) => {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  };

  const columns: Column<PatientResponse>[] = [
    {
      key: 'mrn',
      header: 'MRN'
    },
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">{getInitials(row.first_name, row.last_name)}</div>
          <span>{`${row.first_name} ${row.last_name}`}</span>
        </div>
      )
    },
    {
      key: 'date_of_birth',
      header: 'DOB'
    },
    {
      key: 'gender',
      header: 'Gender',
      render: (value) => <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
    },
    {
      key: 'department',
      header: 'Department',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {value ? String(value) : 'Not assigned'}
        </span>
      )
    },
    {
      key: 'admission_status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Patient
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or MRN..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {ADMISSION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select
            className="select"
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          >
            <option value="">All Departments</option>
            {DEPARTMENT_OPTIONS.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={patients}
        columns={columns}
        loading={loading}
        emptyMessage="No patients found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPatient ? 'Edit Patient' : 'Add Patient'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.first_name}
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.last_name}
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.middle_name || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, middle_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      className="input"
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Gender</label>
                    <select
                      className="select"
                      value={form.gender}
                      onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as any }))}
                      required
                    >
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={form.phone || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="input"
                      value={form.email || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="input"
                      value={form.address || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.emergency_contact_name || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="input"
                      value={form.emergency_contact_phone || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input
                      type="text"
                      className="input"
                      value={form.insurance_provider || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_provider: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Member ID</label>
                    <input
                      type="text"
                      className="input"
                      value={form.insurance_member_id || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, insurance_member_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admission Status</label>
                    <select
                      className="select"
                      value={form.admission_status || 'admitted'}
                      onChange={(e) => setForm(prev => ({ ...prev, admission_status: e.target.value as AdmissionStatus }))}
                    >
                      {ADMISSION_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select
                      className="select"
                      value={form.department || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value as Department || undefined }))}
                    >
                      <option value="">Select Department</option>
                      {DEPARTMENT_OPTIONS.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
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

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}