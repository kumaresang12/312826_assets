import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_appointments, list_medical_records, create_appointment, create_medical_record } from '../api-client';
import type { PatientResponse, PatientUpdateRequest, AppointmentResponse, MedicalRecordResponse, AppointmentCreateRequest, MedicalRecordCreateRequest } from '../types';
import { PATIENT_GENDER_OPTIONS, PATIENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS, RECORD_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function formatDateTime(d: string) { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); }
function formatPhone(p: string) { const m = p.replace(/\D/g, '').match(/^(\d{3})(\d{3})(\d{4})$/); return m ? `(${m[1]}) ${m[2]}-${m[3]}` : p; }
function statusPill(s: string) {
  const cls = s === 'active' ? 'pill-green' : s === 'inactive' ? 'pill-gray' : 'pill-red';
  return <span className={`pill ${cls}`}>{s}</span>;
}
function apptStatusPill(s: string) {
  const map: Record<string, string> = { scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-purple', in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-gray', no_show: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}
function recordTypePill(t: string) {
  const map: Record<string, string> = { clinical_note: 'pill-blue', lab_result: 'pill-green', prescription: 'pill-orange', imaging: 'pill-purple' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t.replace('_', ' ')}</span>;
}
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [apptModal, setApptModal] = useState(false);
  const [recordModal, setRecordModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({});
  const [apptForm, setApptForm] = useState<AppointmentCreateRequest>({ patient_id: '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
  const [recordForm, setRecordForm] = useState<MedicalRecordCreateRequest>({ patient_id: '', provider_id: '', record_type: 'clinical_note', record_date: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, a, r] = await Promise.all([
          get_patient(id),
          list_appointments({ patient_id: id }),
          list_medical_records({ patient_id: id })
        ]);
        setPatient(p);
        setAppointments(a.items);
        setRecords(r.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleEdit = () => {
    if (!patient) return;
    setEditForm({ ...patient });
    setEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, editForm);
      setPatient(updated);
      setEditModal(false);
      showToast('Patient updated');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleNewAppt = () => {
    setApptForm({ patient_id: id || '', provider_id: '', appointment_datetime: '', duration_minutes: 30, appointment_type: 'consultation' });
    setApptModal(true);
  };
  const handleSaveAppt = async () => {
    setSaving(true);
    try {
      await create_appointment(apptForm);
      const res = await list_appointments({ patient_id: id });
      setAppointments(res.items);
      setApptModal(false);
      showToast('Appointment created');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleNewRecord = () => {
    setRecordForm({ patient_id: id || '', provider_id: '', record_type: 'clinical_note', record_date: new Date().toISOString().split('T')[0] });
    setRecordModal(true);
  };
  const handleSaveRecord = async () => {
    setSaving(true);
    try {
      await create_medical_record(recordForm);
      const res = await list_medical_records({ patient_id: id });
      setRecords(res.items);
      setRecordModal(false);
      showToast('Record created');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!patient) return <div className="empty-state">Patient not found</div>;
  const apptColumns: Column<AppointmentResponse>[] = [
    { key: 'appointment_datetime', header: 'Date/Time', render: v => formatDateTime(String(v)) },
    { key: 'provider_name', header: 'Provider' },
    { key: 'appointment_type', header: 'Type', render: v => <span className={`pill ${v === 'urgent' ? 'pill-red' : v === 'consultation' ? 'pill-blue' : v === 'follow_up' ? 'pill-teal' : v === 'procedure' ? 'pill-purple' : 'pill-green'}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => apptStatusPill(String(v)) }
  ];
  const recordColumns: Column<MedicalRecordResponse>[] = [
    { key: 'record_date', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'provider_name', header: 'Provider' },
    { key: 'record_type', header: 'Type', render: v => recordTypePill(String(v)) },
    { key: 'diagnosis', header: 'Diagnosis', render: v => v || '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          {statusPill(patient.status)}
        </div>
        <button className="btn btn-primary" onClick={handleEdit}>Edit Patient</button>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(patient.date_of_birth)}</div></div>
            <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{formatPhone(patient.phone)}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{patient.email}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Street</div><div className="detail-value">{patient.address_street || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{patient.address_city || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{patient.address_state || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">ZIP</div><div className="detail-value">{patient.address_zip || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Emergency Contact & Insurance</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{patient.emergency_contact_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Emergency Phone</div><div className="detail-value">{patient.emergency_contact_phone ? formatPhone(patient.emergency_contact_phone) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Insurance Provider</div><div className="detail-value">{patient.insurance_provider || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Policy Number</div><div className="detail-value">{patient.insurance_policy_number || '-'}</div></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--gray-200)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Appointments</h3>
          <button className="btn btn-primary btn-sm" onClick={handleNewAppt}>+ New Appointment</button>
        </div>
        <DataTable data={appointments} columns={apptColumns} />
      </div>
      <div className="card">
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--gray-200)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Medical Records</h3>
          <button className="btn btn-primary btn-sm" onClick={handleNewRecord}>+ New Record</button>
        </div>
        <DataTable data={records} columns={recordColumns} />
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="icon-btn" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">First Name</label><input className="input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="input" value={editForm.date_of_birth || ''} onChange={e => setEditForm({ ...editForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="select" value={editForm.gender || ''} onChange={e => setEditForm({ ...editForm, gender: e.target.value as typeof editForm.gender })}>{PATIENT_GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Street</label><input className="input" value={editForm.address_street || ''} onChange={e => setEditForm({ ...editForm, address_street: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">City</label><input className="input" value={editForm.address_city || ''} onChange={e => setEditForm({ ...editForm, address_city: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="input" value={editForm.address_state || ''} onChange={e => setEditForm({ ...editForm, address_state: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="input" value={editForm.address_zip || ''} onChange={e => setEditForm({ ...editForm, address_zip: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Name</label><input className="input" value={editForm.emergency_contact_name || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Phone</label><input className="input" value={editForm.emergency_contact_phone || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="input" value={editForm.insurance_provider || ''} onChange={e => setEditForm({ ...editForm, insurance_provider: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="input" value={editForm.insurance_policy_number || ''} onChange={e => setEditForm({ ...editForm, insurance_policy_number: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {apptModal && (
        <div className="modal-overlay" onClick={() => setApptModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Appointment</h2><button className="icon-btn" onClick={() => setApptModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Provider ID <span className="required">*</span></label><input className="input" placeholder="Enter provider UUID" value={apptForm.provider_id} onChange={e => setApptForm({ ...apptForm, provider_id: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Date/Time <span className="required">*</span></label><input type="datetime-local" className="input" value={apptForm.appointment_datetime} onChange={e => setApptForm({ ...apptForm, appointment_datetime: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Duration (min) <span className="required">*</span></label><input type="number" className="input" value={apptForm.duration_minutes} onChange={e => setApptForm({ ...apptForm, duration_minutes: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="select" value={apptForm.appointment_type} onChange={e => setApptForm({ ...apptForm, appointment_type: e.target.value as typeof apptForm.appointment_type })}>{APPOINTMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group full"><label className="form-label">Reason</label><textarea className="textarea" value={apptForm.reason || ''} onChange={e => setApptForm({ ...apptForm, reason: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setApptModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveAppt} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {recordModal && (
        <div className="modal-overlay" onClick={() => setRecordModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Medical Record</h2><button className="icon-btn" onClick={() => setRecordModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Provider ID <span className="required">*</span></label><input className="input" placeholder="Enter provider UUID" value={recordForm.provider_id} onChange={e => setRecordForm({ ...recordForm, provider_id: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Record Date <span className="required">*</span></label><input type="date" className="input" value={recordForm.record_date} onChange={e => setRecordForm({ ...recordForm, record_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="select" value={recordForm.record_type} onChange={e => setRecordForm({ ...recordForm, record_type: e.target.value as typeof recordForm.record_type })}>{RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Diagnosis</label><input className="input" value={recordForm.diagnosis || ''} onChange={e => setRecordForm({ ...recordForm, diagnosis: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Chief Complaint</label><input className="input" value={recordForm.chief_complaint || ''} onChange={e => setRecordForm({ ...recordForm, chief_complaint: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Notes</label><textarea className="textarea" value={recordForm.notes || ''} onChange={e => setRecordForm({ ...recordForm, notes: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setRecordModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveRecord} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}