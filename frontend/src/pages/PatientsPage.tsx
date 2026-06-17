import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_patients, create_patient, update_patient, update_patient_triage, delete_patient } from '../api-client';
import type { PatientResponse, PatientCreate, PatientUpdate, TriageUpdate, PatientListParams, PatientStatus } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function PatientsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PatientListParams>({
    search: '',
    triage_level: undefined,
    status: (searchParams.get('status') as PatientStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriageModal, setShowTriageModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResponse | null>(null);
  const [createForm, setCreateForm] = useState<PatientCreate>({
    first_name: '', last_name: '', date_of_birth: '', chief_complaint: '', gender: 'unknown', allergies: '', triage_level: 3,
    heart_rate: undefined, blood_pressure_systolic: undefined, blood_pressure_diastolic: undefined,
    temperature: undefined, respiratory_rate: undefined, oxygen_saturation: undefined,
  });
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [triageForm, setTriageForm] = useState<TriageUpdate>({ triage_level: 3 });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: PatientListParams) => {
    setLoading(true);
    try {
      const res = await list_patients(params);
      setPatients(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_patient(createForm);
      showToast('Patient created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', date_of_birth: '', chief_complaint: '', gender: 'unknown', allergies: '', triage_level: 3 });
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleEdit = async () => {
    if (!selectedPatient) return;
    setSubmitting(true);
    try {
      await update_patient(selectedPatient.id, editForm);
      showToast('Patient updated successfully', 'success');
      setShowEditModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleTriage = async () => {
    if (!selectedPatient) return;
    setSubmitting(true);
    try {
      await update_patient_triage(selectedPatient.id, triageForm);
      showToast('Triage updated successfully', 'success');
      setShowTriageModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (patient: PatientResponse) => {
    if (!window.confirm(`Delete patient ${patient.first_name} ${patient.last_name}?`)) return;
    try {
      await delete_patient(patient.id);
      showToast('Patient deleted', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (patient: PatientResponse, newStatus: PatientStatus) => {
    try {
      await update_patient(patient.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEditModal = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setEditForm({
      first_name: patient.first_name, last_name: patient.last_name, chief_complaint: patient.chief_complaint,
      allergies: patient.allergies || '', status: patient.status, heart_rate: patient.heart_rate || undefined,
      blood_pressure_systolic: patient.blood_pressure_systolic || undefined,
      blood_pressure_diastolic: patient.blood_pressure_diastolic || undefined,
      temperature: patient.temperature || undefined, respiratory_rate: patient.respiratory_rate || undefined,
      oxygen_saturation: patient.oxygen_saturation || undefined,
    });
    setShowEditModal(true);
  };
  const openTriageModal = (patient: PatientResponse) => {
    setSelectedPatient(patient);
    setTriageForm({
      triage_level: patient.triage_level, triage_notes: patient.triage_notes || '',
      heart_rate: patient.heart_rate || undefined, blood_pressure_systolic: patient.blood_pressure_systolic || undefined,
      blood_pressure_diastolic: patient.blood_pressure_diastolic || undefined, temperature: patient.temperature || undefined,
      respiratory_rate: patient.respiratory_rate || undefined, oxygen_saturation: patient.oxygen_saturation || undefined,
    });
    setShowTriageModal(true);
  };
  const columns: Column<PatientResponse>[] = [
    { key: 'mrn', header: 'MRN' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'triage_level', header: 'Triage', render: (v) => <span className={`pill pill-triage-${v}`}>ESI {String(v)}</span> },
    { key: 'chief_complaint', header: 'Chief Complaint', render: (v) => <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="form-select" value={String(v)} onChange={(e) => handleStatusChange(row, e.target.value as PatientStatus)} onClick={(e) => e.stopPropagation()} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
        {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'bed_number', header: 'Bed', render: (v) => v ? String(v) : '—' },
    { key: 'arrival_time', header: 'Arrival', render: (v) => new Date(String(v)).toLocaleTimeString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-btns" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" title="View" onClick={() => navigate(`/patients/${row.id}`)}>👁️</button>
        <button className="icon-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
        <button className="icon-btn" title="Triage" onClick={() => openTriageModal(row)}>🩺</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patients</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Patient</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <span className="filter-label">Search</span>
              <input type="text" className="form-input" placeholder="Name or MRN..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
            </div>
            <div className="filter-group">
              <span className="filter-label">Triage Level</span>
              <select className="form-select" value={filters.triage_level || ''} onChange={(e) => setFilters({ ...filters, triage_level: e.target.value ? Number(e.target.value) : undefined, page: 1 })}>
                <option value="">All</option>
                {[1,2,3,4,5].map(l => <option key={l} value={l}>ESI {l}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <span className="filter-label">Status</span>
              <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PatientStatus || undefined, page: 1 })}>
                <option value="">All</option>
                {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="loading"><div className="spinner" />Loading...</div> : error ? <div style={{ color: 'var(--danger)' }}>Error: {error}</div> : <DataTable data={patients} columns={columns} keyField="id" />}
          {!loading && totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {patients.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add New Patient</span><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input type="text" className="form-input" value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input type="text" className="form-input" value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Date of Birth <span className="required">*</span></label><input type="date" className="form-input" value={createForm.date_of_birth} onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label>Gender</label><select className="form-select" value={createForm.gender} onChange={(e) => setCreateForm({ ...createForm, gender: e.target.value as typeof createForm.gender })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Chief Complaint <span className="required">*</span></label><textarea className="form-textarea" value={createForm.chief_complaint} onChange={(e) => setCreateForm({ ...createForm, chief_complaint: e.target.value })} /></div>
              <div className="form-group"><label>Allergies</label><textarea className="form-textarea" value={createForm.allergies || ''} onChange={(e) => setCreateForm({ ...createForm, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Triage Level (ESI)</label><select className="form-select" value={createForm.triage_level} onChange={(e) => setCreateForm({ ...createForm, triage_level: Number(e.target.value) })}>{[1,2,3,4,5].map(l => <option key={l} value={l}>ESI {l}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Heart Rate</label><input type="number" className="form-input" value={createForm.heart_rate ?? ''} onChange={(e) => setCreateForm({ ...createForm, heart_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>O2 Sat (%)</label><input type="number" className="form-input" value={createForm.oxygen_saturation ?? ''} onChange={(e) => setCreateForm({ ...createForm, oxygen_saturation: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" className="form-input" value={createForm.blood_pressure_systolic ?? ''} onChange={(e) => setCreateForm({ ...createForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" className="form-input" value={createForm.blood_pressure_diastolic ?? ''} onChange={(e) => setCreateForm({ ...createForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Temp (°F)</label><input type="number" step="0.1" className="form-input" value={createForm.temperature ?? ''} onChange={(e) => setCreateForm({ ...createForm, temperature: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Resp Rate</label><input type="number" className="form-input" value={createForm.respiratory_rate ?? ''} onChange={(e) => setCreateForm({ ...createForm, respiratory_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.first_name || !createForm.last_name || !createForm.date_of_birth || !createForm.chief_complaint}>{submitting ? 'Creating...' : 'Create Patient'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Patient</span><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name</label><input type="text" className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label>Last Name</label><input type="text" className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Chief Complaint</label><textarea className="form-textarea" value={editForm.chief_complaint || ''} onChange={(e) => setEditForm({ ...editForm, chief_complaint: e.target.value })} /></div>
              <div className="form-group"><label>Allergies</label><textarea className="form-textarea" value={editForm.allergies || ''} onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PatientStatus })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showTriageModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowTriageModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Update Triage</span><button className="modal-close" onClick={() => setShowTriageModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Triage Level (ESI) <span className="required">*</span></label><select className="form-select" value={triageForm.triage_level} onChange={(e) => setTriageForm({ ...triageForm, triage_level: Number(e.target.value) })}>{[1,2,3,4,5].map(l => <option key={l} value={l}>ESI {l}</option>)}</select></div>
              <div className="form-group"><label>Triage Notes</label><textarea className="form-textarea" value={triageForm.triage_notes || ''} onChange={(e) => setTriageForm({ ...triageForm, triage_notes: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Heart Rate</label><input type="number" className="form-input" value={triageForm.heart_rate ?? ''} onChange={(e) => setTriageForm({ ...triageForm, heart_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>O2 Sat (%)</label><input type="number" className="form-input" value={triageForm.oxygen_saturation ?? ''} onChange={(e) => setTriageForm({ ...triageForm, oxygen_saturation: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" className="form-input" value={triageForm.blood_pressure_systolic ?? ''} onChange={(e) => setTriageForm({ ...triageForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" className="form-input" value={triageForm.blood_pressure_diastolic ?? ''} onChange={(e) => setTriageForm({ ...triageForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Temp (°F)</label><input type="number" step="0.1" className="form-input" value={triageForm.temperature ?? ''} onChange={(e) => setTriageForm({ ...triageForm, temperature: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Resp Rate</label><input type="number" className="form-input" value={triageForm.respiratory_rate ?? ''} onChange={(e) => setTriageForm({ ...triageForm, respiratory_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriageModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTriage} disabled={submitting}>{submitting ? 'Saving...' : 'Update Triage'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}