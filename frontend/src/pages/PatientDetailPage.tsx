import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_medical_records, create_medical_record, update_medical_record, delete_medical_record, list_doctors, list_appointments } from '../api-client';
import type { PatientResponse, PatientUpdate, MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, DoctorResponse, AppointmentResponse } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS, BLOOD_TYPE_OPTIONS, RECORD_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [records, setRecords] = useState<MedicalRecordResponse[]>([]);
  const [doctors, setDoctors] = useState<DoctorResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecordResponse | null>(null);
  const [patientForm, setPatientForm] = useState<PatientUpdate>({});
  const [recordForm, setRecordForm] = useState<MedicalRecordCreate>({
    patient_id: '', doctor_id: '', record_type: 'consultation', record_date: new Date().toISOString().split('T')[0], title: ''
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [p, r, d, a] = await Promise.all([
          get_patient(id),
          list_medical_records({ patient_id: id, page_size: 100 }),
          list_doctors({ page_size: 100 }),
          list_appointments({ patient_id: id, page_size: 100 })
        ]);
        setPatient(p);
        setRecords(r.items);
        setDoctors(d.items);
        setAppointments(a.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditPatient = () => {
    if (!patient) return;
    setPatientForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, phone_number: patient.phone_number, email: patient.email, address: patient.address,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      blood_type: patient.blood_type, allergies: patient.allergies, status: patient.status
    });
    setShowEditModal(true);
  };
  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, patientForm);
      setPatient(updated);
      setShowEditModal(false);
      setToast('Patient updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openCreateRecord = () => {
    setEditRecord(null);
    setRecordForm({
      patient_id: id || '', doctor_id: '', record_type: 'consultation',
      record_date: new Date().toISOString().split('T')[0], title: ''
    });
    setShowRecordModal(true);
  };
  const openEditRecord = (r: MedicalRecordResponse) => {
    setEditRecord(r);
    setRecordForm({
      patient_id: r.patient_id, doctor_id: r.doctor_id, appointment_id: r.appointment_id,
      record_type: r.record_type, record_date: r.record_date, title: r.title,
      description: r.description, diagnosis: r.diagnosis, treatment: r.treatment,
      medications: r.medications, follow_up_instructions: r.follow_up_instructions
    });
    setShowRecordModal(true);
  };
  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editRecord) {
        const upd: MedicalRecordUpdate = {
          record_type: recordForm.record_type, record_date: recordForm.record_date, title: recordForm.title,
          description: recordForm.description, diagnosis: recordForm.diagnosis, treatment: recordForm.treatment,
          medications: recordForm.medications, follow_up_instructions: recordForm.follow_up_instructions
        };
        const updated = await update_medical_record(editRecord.id, upd);
        setRecords(rs => rs.map(r => r.id === updated.id ? updated : r));
        setToast('Record updated');
      } else {
        const created = await create_medical_record(recordForm);
        setRecords(rs => [created, ...rs]);
        setToast('Record created');
      }
      setShowRecordModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteRecord = async (recordId: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_medical_record(recordId);
      setRecords(rs => rs.filter(r => r.id !== recordId));
      setToast('Record deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getRecordTypePill = (t: string) => {
    const cls = t === 'consultation' ? 'pill-blue' : t === 'lab_result' ? 'pill-purple' : t === 'prescription' ? 'pill-green' : t === 'diagnosis' ? 'pill-orange' : 'pill-red';
    return <span className={`pill ${cls}`}>{t.replace('_', ' ')}</span>;
  };
  const getStatusPill = (s: string) => {
    const cls = s === 'active' ? 'pill-green' : s === 'discharged' ? 'pill-blue' : 'pill-gray';
    return <span className={`pill ${cls}`}>{s}</span>;
  };
  const recordColumns: Column<MedicalRecordResponse>[] = [
    { key: 'record_number', header: 'Record #' },
    { key: 'record_date', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'record_type', header: 'Type', render: v => getRecordTypePill(String(v)) },
    { key: 'title', header: 'Title' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="action-btn edit" title="Edit" onClick={() => openEditRecord(r)}>✏️</button>
        <button className="action-btn delete" title="Delete" onClick={() => handleDeleteRecord(r.id)}>🗑️</button>
      </div>
    )}
  ];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!patient) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/patients')}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>{patient.first_name} {patient.last_name}</h1>
          <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>MRN: {patient.mrn}</span>
        </div>
        <button className="btn btn-primary" onClick={openEditPatient}>Edit Patient</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-info">
          <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(patient.status)}</span></div>
          <div className="detail-item"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(patient.date_of_birth)}</span></div>
          <div className="detail-item"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender}</span></div>
          <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone_number}</span></div>
          <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Blood Type</span><span className="detail-value">{patient.blood_type || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Address</span><span className="detail-value">{patient.address || '-'}</span></div>
          <div className="detail-item"><span className="detail-label">Emergency Contact</span><span className="detail-value">{patient.emergency_contact_name || '-'} {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ''}</span></div>
          <div className="detail-item"><span className="detail-label">Insurance</span><span className="detail-value">{patient.insurance_provider || '-'} {patient.insurance_policy_number ? `(${patient.insurance_policy_number})` : ''}</span></div>
          <div className="detail-item"><span className="detail-label">Allergies</span><span className="detail-value">{patient.allergies || 'None'}</span></div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="section-title" style={{ margin: 0, border: 'none', paddingBottom: 0 }}>Medical Records</h2>
        <button className="btn btn-primary" onClick={openCreateRecord}>+ Add Record</button>
      </div>
      <div className="table-container">
        <DataTable data={records} columns={recordColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdatePatient}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={patientForm.first_name || ''} onChange={e => setPatientForm({ ...patientForm, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={patientForm.last_name || ''} onChange={e => setPatientForm({ ...patientForm, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input className="form-input" type="date" value={patientForm.date_of_birth || ''} onChange={e => setPatientForm({ ...patientForm, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={patientForm.gender || ''} onChange={e => setPatientForm({ ...patientForm, gender: e.target.value as typeof patientForm.gender })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={patientForm.status || ''} onChange={e => setPatientForm({ ...patientForm, status: e.target.value as typeof patientForm.status })}>
                      {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={patientForm.phone_number || ''} onChange={e => setPatientForm({ ...patientForm, phone_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={patientForm.email || ''} onChange={e => setPatientForm({ ...patientForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Type</label>
                    <select className="form-select" value={patientForm.blood_type || ''} onChange={e => setPatientForm({ ...patientForm, blood_type: e.target.value as typeof patientForm.blood_type || undefined })}>
                      <option value="">Select</option>
                      {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={patientForm.address || ''} onChange={e => setPatientForm({ ...patientForm, address: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input className="form-input" value={patientForm.emergency_contact_name || ''} onChange={e => setPatientForm({ ...patientForm, emergency_contact_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input className="form-input" value={patientForm.emergency_contact_phone || ''} onChange={e => setPatientForm({ ...patientForm, emergency_contact_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Insurance Provider</label>
                    <input className="form-input" value={patientForm.insurance_provider || ''} onChange={e => setPatientForm({ ...patientForm, insurance_provider: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Policy Number</label>
                    <input className="form-input" value={patientForm.insurance_policy_number || ''} onChange={e => setPatientForm({ ...patientForm, insurance_policy_number: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Allergies</label>
                    <textarea className="form-textarea" value={patientForm.allergies || ''} onChange={e => setPatientForm({ ...patientForm, allergies: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRecordModal && (
        <div className="modal-overlay" onClick={() => setShowRecordModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editRecord ? 'Edit Record' : 'Add Medical Record'}</h2>
              <button className="modal-close" onClick={() => setShowRecordModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmitRecord}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Doctor <span className="required">*</span></label>
                    <select className="form-select" required value={recordForm.doctor_id} onChange={e => setRecordForm({ ...recordForm, doctor_id: e.target.value })}>
                      <option value="">Select Doctor</option>
                      {doctors.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appointment</label>
                    <select className="form-select" value={recordForm.appointment_id || ''} onChange={e => setRecordForm({ ...recordForm, appointment_id: e.target.value || undefined })}>
                      <option value="">None</option>
                      {appointments.map(a => <option key={a.id} value={a.id}>{a.appointment_number} - {formatDate(a.scheduled_at)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Record Type <span className="required">*</span></label>
                    <select className="form-select" required value={recordForm.record_type} onChange={e => setRecordForm({ ...recordForm, record_type: e.target.value as typeof recordForm.record_type })}>
                      {RECORD_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Record Date <span className="required">*</span></label>
                    <input className="form-input" type="date" required value={recordForm.record_date} onChange={e => setRecordForm({ ...recordForm, record_date: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Title <span className="required">*</span></label>
                    <input className="form-input" required value={recordForm.title} onChange={e => setRecordForm({ ...recordForm, title: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={recordForm.description || ''} onChange={e => setRecordForm({ ...recordForm, description: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Diagnosis</label>
                    <textarea className="form-textarea" value={recordForm.diagnosis || ''} onChange={e => setRecordForm({ ...recordForm, diagnosis: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Treatment</label>
                    <textarea className="form-textarea" value={recordForm.treatment || ''} onChange={e => setRecordForm({ ...recordForm, treatment: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Medications</label>
                    <textarea className="form-textarea" value={recordForm.medications || ''} onChange={e => setRecordForm({ ...recordForm, medications: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Follow-up Instructions</label>
                    <textarea className="form-textarea" value={recordForm.follow_up_instructions || ''} onChange={e => setRecordForm({ ...recordForm, follow_up_instructions: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRecordModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}