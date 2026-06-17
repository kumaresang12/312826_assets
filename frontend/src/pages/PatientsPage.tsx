import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, delete_patient, perform_triage } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, TriageAssessmentCreate } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, TRIAGE_LEVELS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '',
    status: (searchParams.get('status') as PatientListParams['status']) || undefined,
    triage_level: searchParams.get('triage_level') ? Number(searchParams.get('triage_level')) : undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriageModal, setShowTriageModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [createForm, setCreateForm] = useState<PatientCreate>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    chief_complaint: '',
  });
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [triageForm, setTriageForm] = useState<TriageAssessmentCreate>({
    esi_level: 3,
    blood_pressure_systolic: 120,
    blood_pressure_diastolic: 80,
    heart_rate: 80,
    respiratory_rate: 16,
    temperature: 37,
    oxygen_saturation: 98,
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPatients = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_patients(filters);
      setPatients(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPatients();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_patient(createForm);
      setToast('Patient registered successfully');
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', date_of_birth: '', chief_complaint: '' });
      loadPatients();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedPatient) return;
    setSubmitting(true);
    try {
      await update_patient(selectedPatient.id, editForm);
      setToast('Patient updated successfully');
      setShowEditModal(false);
      setSelectedPatient(null);
      loadPatients();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleTriage = async () => {
    if (!selectedPatient) return;
    setSubmitting(true);
    try {
      await perform_triage(selectedPatient.id, triageForm);
      setToast('Triage completed');
      setShowTriageModal(false);
      setSelectedPatient(null);
      loadPatients();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Discharge ${patient.first_name} ${patient.last_name}?`)) return;
    try {
      await delete_patient(patient.id);
      setToast('Patient discharged');
      loadPatients();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setEditForm({
      chief_complaint: patient.chief_complaint,
      allergies: patient.allergies,
      status: patient.status,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
    });
    setShowEditModal(true);
  };
  const openTriageModal = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setTriageForm({
      esi_level: patient.triage_level ?? 3,
      blood_pressure_systolic: 120,
      blood_pressure_diastolic: 80,
      heart_rate: 80,
      respiratory_rate: 16,
      temperature: 37,
      oxygen_saturation: 98,
    });
    setShowTriageModal(true);
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    {
      key: 'triage_level',
      header: 'Triage',
      render: (val) => val ? <span className={`triage-badge triage-${val}`}>{String(val)}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>,
    },
    { key: 'chief_complaint', header: 'Chief Complaint' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'assigned_bed_number', header: 'Bed', render: (val) => val ?? '—' },
    {
      key: 'arrival_time',
      header: 'Arrival',
      render: (val) => new Date(String(val)).toLocaleString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" title="View" onClick={() => navigate(`/patients/${row.id}`)}>👁</button>
          <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" title="Triage" onClick={() => openTriageModal(row)}>🩺</button>
          <button className="icon-btn danger" title="Discharge" onClick={() => handleDelete(row)}>🚪</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Register Patient</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search name or MRN..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.triage_level ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, triage_level: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
        >
          <option value="">All Triage Levels</option>
          {TRIAGE_LEVELS.map((l) => (
            <option key={l} value={l}>ESI {l}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as PatientListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PATIENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading patients...</div>
      ) : patients.length === 0 ? (
        <div className="empty-state">No patients in queue</div>
      ) : (
        <>
          <div className="card">
            <DataTable data={patients} columns={columns} keyField="id" />
          </div>
          <div className="pagination">
            <button
              className="btn btn-secondary btn-sm"
              disabled={filters.page === 1}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
            >
              Previous
            </button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size ?? 20))}</span>
            <button
              className="btn btn-secondary btn-sm"
              disabled={(filters.page ?? 1) * (filters.page_size ?? 20) >= total}
              onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
            >
              Next
            </button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Register Patient</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm((f) => ({ ...f, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm((f) => ({ ...f, last_name: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm((f) => ({ ...f, date_of_birth: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-select"
                    value={createForm.gender ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, gender: (e.target.value || undefined) as PatientCreate['gender'] }))}
                  >
                    <option value="">Select...</option>
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Chief Complaint</label>
                <textarea
                  className="form-textarea"
                  value={createForm.chief_complaint}
                  onChange={(e) => setCreateForm((f) => ({ ...f, chief_complaint: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea
                  className="form-textarea"
                  value={createForm.allergies ?? ''}
                  onChange={(e) => setCreateForm((f) => ({ ...f, allergies: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.emergency_contact_name ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, emergency_contact_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.emergency_contact_phone ?? ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, emergency_contact_phone: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Registering...' : 'Register'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea
                  className="form-textarea"
                  value={editForm.chief_complaint ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, chief_complaint: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea
                  className="form-textarea"
                  value={editForm.allergies ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, allergies: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: (e.target.value || undefined) as PatientUpdate['status'] }))}
                >
                  {PATIENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.emergency_contact_name ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, emergency_contact_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.emergency_contact_phone ?? ''}
                    onChange={(e) => setEditForm((f) => ({ ...f, emergency_contact_phone: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showTriageModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowTriageModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Triage Assessment</h2>
              <button className="modal-close" onClick={() => setShowTriageModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">ESI Level</label>
                <select
                  className="form-select"
                  value={triageForm.esi_level}
                  onChange={(e) => setTriageForm((f) => ({ ...f, esi_level: Number(e.target.value) }))}
                >
                  {TRIAGE_LEVELS.map((l) => (
                    <option key={l} value={l}>Level {l}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">BP Systolic</label>
                  <input
                    type="number"
                    className="form-input"
                    value={triageForm.blood_pressure_systolic}
                    onChange={(e) => setTriageForm((f) => ({ ...f, blood_pressure_systolic: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">BP Diastolic</label>
                  <input
                    type="number"
                    className="form-input"
                    value={triageForm.blood_pressure_diastolic}
                    onChange={(e) => setTriageForm((f) => ({ ...f, blood_pressure_diastolic: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Heart Rate</label>
                  <input
                    type="number"
                    className="form-input"
                    value={triageForm.heart_rate}
                    onChange={(e) => setTriageForm((f) => ({ ...f, heart_rate: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Respiratory Rate</label>
                  <input
                    type="number"
                    className="form-input"
                    value={triageForm.respiratory_rate}
                    onChange={(e) => setTriageForm((f) => ({ ...f, respiratory_rate: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Temperature (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    value={triageForm.temperature}
                    onChange={(e) => setTriageForm((f) => ({ ...f, temperature: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">O2 Saturation (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={triageForm.oxygen_saturation}
                    onChange={(e) => setTriageForm((f) => ({ ...f, oxygen_saturation: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Pain Level (0-10)</label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  className="form-input"
                  value={triageForm.pain_level ?? 0}
                  onChange={(e) => setTriageForm((f) => ({ ...f, pain_level: Number(e.target.value) }))}
                />
                <span>{triageForm.pain_level ?? 0}</span>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={triageForm.notes ?? ''}
                  onChange={(e) => setTriageForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriageModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTriage} disabled={submitting}>
                {submitting ? 'Saving...' : 'Complete Triage'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}