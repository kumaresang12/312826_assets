import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { AdmissionResponse, AdmissionRequest, AdmissionListParams, PatientResponse, Status } from '../types';
import { get_admissions, create_admission, update_admission, get_patients } from '../api-client';
import { ADMISSION_SOURCE_OPTIONS, STATUS_OPTIONS } from '../types';

export default function AdmissionsPage() {
  const navigate = useNavigate();
  const [admissions, setAdmissions] = useState<AdmissionResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAdmission, setEditingAdmission] = useState<AdmissionResponse | null>(null);
  const [filters, setFilters] = useState<AdmissionListParams>({});
  const [form, setForm] = useState<AdmissionRequest>({
    patient_id: '',
    admission_source: 'emergency_room',
    chief_complaint: '',
    attending_physician: null,
    ward: null,
    bed_number: null,
    admission_notes: null,
  });

  const loadAdmissions = async (params: AdmissionListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_admissions(params);
      setAdmissions(response.admissions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 });
      setPatients(response.patients);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  useEffect(() => {
    loadAdmissions(filters);
  }, [filters]);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingAdmission(null);
    setForm({
      patient_id: '',
      admission_source: 'emergency_room',
      chief_complaint: '',
      attending_physician: null,
      ward: null,
      bed_number: null,
      admission_notes: null,
    });
    setShowModal(true);
  };

  const handleEdit = (admission: AdmissionResponse) => {
    setEditingAdmission(admission);
    setForm({
      patient_id: admission.patient_id,
      admission_source: admission.admission_source,
      chief_complaint: admission.chief_complaint,
      attending_physician: admission.attending_physician,
      ward: admission.ward,
      bed_number: admission.bed_number,
      admission_notes: admission.admission_notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAdmission) {
        const updated = await update_admission(editingAdmission.id, form);
        setAdmissions(admissions.map(a => a.id === updated.id ? updated : a));
        setToast('Admission updated successfully');
      } else {
        const created = await create_admission(form);
        setAdmissions([created, ...admissions]);
        setToast('Admission created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active': return 'badge-info';
      case 'pending_discharge': return 'badge-warning';
      case 'discharged': return 'badge-secondary';
      default: return 'badge-secondary';
    }
  };

  const columns: Column<AdmissionResponse>[] = [
    {
      key: 'admission_date',
      header: 'Admission Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'patient_mrn', header: 'MRN' },
    { key: 'ward', header: 'Ward' },
    { key: 'bed_number', header: 'Bed' },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    { key: 'attending_physician', header: 'Attending' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/admissions/${row.id}`)}>
            Details
          </button>
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admission Management</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={handleCreate}>
            + New Admission
          </button>
          <button className="icon-btn" onClick={() => loadAdmissions(filters)}>
            🔄
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value as Status) || undefined })}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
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
          data={admissions}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No admissions found"
        />
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAdmission ? 'Edit Admission' : 'New Admission'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-select"
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    required
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name} ({patient.mrn})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Admission Source *</label>
                    <select
                      className="form-select"
                      value={form.admission_source}
                      onChange={(e) => setForm({ ...form, admission_source: e.target.value as any })}
                      required
                    >
                      {ADMISSION_SOURCE_OPTIONS.map(source => (
                        <option key={source} value={source}>
                          {source.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Attending Physician</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.attending_physician || ''}
                      onChange={(e) => setForm({ ...form, attending_physician: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ward</label>
                    <select
                      className="form-select"
                      value={form.ward || ''}
                      onChange={(e) => setForm({ ...form, ward: e.target.value || null })}
                    >
                      <option value="">Select Ward</option>
                      <option value="ICU">ICU</option>
                      <option value="Medical">Medical</option>
                      <option value="Surgical">Surgical</option>
                      <option value="Emergency">Emergency</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bed Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.bed_number || ''}
                      onChange={(e) => setForm({ ...form, bed_number: e.target.value || null })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Complaint *</label>
                  <textarea
                    className="form-textarea"
                    value={form.chief_complaint}
                    onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Admission Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.admission_notes || ''}
                    onChange={(e) => setForm({ ...form, admission_notes: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAdmission ? 'Update' : 'Create'}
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