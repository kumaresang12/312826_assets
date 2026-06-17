import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_medication_administrations, create_medication_administration, list_nurse_rounds, create_nurse_round, list_discharge_plans, create_discharge_plan } from '../api-client';
import type { PatientResponse, PatientUpdate, MedicationAdministrationResponse, MedicationAdministrationCreate, NurseRoundResponse, NurseRoundCreate, DischargePlanResponse, DischargePlanCreate } from '../types';
import { PATIENT_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS, MEDICATION_STATUS_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationAdministrationResponse[]>([]);
  const [rounds, setRounds] = useState<NurseRoundResponse[]>([]);
  const [dischargePlans, setDischargePlans] = useState<DischargePlanResponse[]>([]);
  const [activeTab, setActiveTab] = useState<'info' | 'meds' | 'rounds' | 'discharge'>('info');
  const [loading, setLoading] = useState(true);
  const [editingPatient, setEditingPatient] = useState<PatientResponse | null>(null);
  const [showMedModal, setShowMedModal] = useState(false);
  const [showRoundModal, setShowRoundModal] = useState(false);
  const [showDischargeModal, setShowDischargeModal] = useState(false);
  const [medForm, setMedForm] = useState<MedicationAdministrationCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', scheduled_time: '', notes: '' });
  const [roundForm, setRoundForm] = useState<NurseRoundCreate>({ patient_id: '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
  const [dischargeForm, setDischargeForm] = useState<DischargePlanCreate>({ patient_id: '', estimated_discharge_date: '', discharge_instructions: '', follow_up_appointments: '', medication_reconciliation: '', insurance_cleared: false });
  const [toast, setToast] = useState<string | null>(null);
  const loadPatient = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_patient(id);
      setPatient(data);
      setMedForm(f => ({ ...f, patient_id: id }));
      setRoundForm(f => ({ ...f, patient_id: id }));
      setDischargeForm(f => ({ ...f, patient_id: id }));
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadMedications = async () => {
    if (!id) return;
    try {
      const data = await list_medication_administrations({ patient_id: id, page_size: 100 });
      setMedications(data.items);
    } catch (e) { console.error(e); }
  };
  const loadRounds = async () => {
    if (!id) return;
    try {
      const data = await list_nurse_rounds({ patient_id: id, page_size: 100 });
      setRounds(data.items);
    } catch (e) { console.error(e); }
  };
  const loadDischargePlans = async () => {
    if (!id) return;
    try {
      const data = await list_discharge_plans({ patient_id: id, page_size: 100 });
      setDischargePlans(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadPatient(); loadMedications(); loadRounds(); loadDischargePlans(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdatePatient = async () => {
    if (!editingPatient) return;
    try {
      const updateData: PatientUpdate = { diagnosis: editingPatient.diagnosis, acuity_level: editingPatient.acuity_level, allergies: editingPatient.allergies, status: editingPatient.status, attending_physician: editingPatient.attending_physician };
      await update_patient(editingPatient.id, updateData);
      setEditingPatient(null);
      setToast('Patient updated');
      loadPatient();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateMed = async () => {
    try {
      await create_medication_administration(medForm);
      setShowMedModal(false);
      setMedForm({ patient_id: id || '', medication_name: '', dosage: '', route: 'oral', scheduled_time: '', notes: '' });
      setToast('Medication scheduled');
      loadMedications();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateRound = async () => {
    try {
      await create_nurse_round(roundForm);
      setShowRoundModal(false);
      setRoundForm({ patient_id: id || '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
      setToast('Round recorded');
      loadRounds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateDischarge = async () => {
    try {
      await create_discharge_plan(dischargeForm);
      setShowDischargeModal(false);
      setDischargeForm({ patient_id: id || '', estimated_discharge_date: '', discharge_instructions: '', follow_up_appointments: '', medication_reconciliation: '', insurance_cleared: false });
      setToast('Discharge plan created');
      loadDischargePlans();
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="loading">Loading patient...</div>;
  if (!patient) return <div className="empty-state"><p>Patient not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '0.5rem' }}>{patient.first_name} {patient.last_name}</h1>
          <span className={`pill pill-${patient.status}`}>{patient.status}</span>
        </div>
        <button className="btn btn-primary" onClick={() => setEditingPatient(patient)}>Edit Patient</button>
      </div>
      <div className="tabs">
        <button className={`tab ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')}>Patient Info</button>
        <button className={`tab ${activeTab === 'meds' ? 'active' : ''}`} onClick={() => setActiveTab('meds')}>Medications ({medications.length})</button>
        <button className={`tab ${activeTab === 'rounds' ? 'active' : ''}`} onClick={() => setActiveTab('rounds')}>Rounds ({rounds.length})</button>
        <button className={`tab ${activeTab === 'discharge' ? 'active' : ''}`} onClick={() => setActiveTab('discharge')}>Discharge ({dischargePlans.length})</button>
      </div>
      {activeTab === 'info' && (
        <div className="card">
          <div className="detail-info">
            <div className="detail-item"><label>MRN</label><span>{patient.medical_record_number}</span></div>
            <div className="detail-item"><label>Date of Birth</label><span>{patient.date_of_birth}</span></div>
            <div className="detail-item"><label>Admission Date</label><span>{new Date(patient.admission_date).toLocaleDateString()}</span></div>
            <div className="detail-item"><label>Ward</label><span>{patient.ward || '-'}</span></div>
            <div className="detail-item"><label>Bed</label><span>{patient.bed_number || '-'}</span></div>
            <div className="detail-item"><label>Acuity Level</label><span className={`pill acuity-${patient.acuity_level}`}>{patient.acuity_level}</span></div>
            <div className="detail-item"><label>Attending Physician</label><span>{patient.attending_physician || '-'}</span></div>
            <div className="detail-item"><label>Diagnosis</label><span>{patient.diagnosis || '-'}</span></div>
            <div className="detail-item"><label>Allergies</label><span>{patient.allergies || 'None known'}</span></div>
          </div>
        </div>
      )}
      {activeTab === 'meds' && (
        <div>
          <div style={{ marginBottom: '1rem' }}><button className="btn btn-primary" onClick={() => setShowMedModal(true)}>+ Add Medication</button></div>
          {medications.length === 0 ? <div className="empty-state"><p>No medications scheduled</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Medication</th><th>Dosage</th><th>Route</th><th>Scheduled</th><th>Status</th><th>Administered By</th></tr></thead>
                <tbody>
                  {medications.map(m => (
                    <tr key={m.id}>
                      <td>{m.medication_name}</td>
                      <td>{m.dosage}</td>
                      <td>{m.route}</td>
                      <td>{new Date(m.scheduled_time).toLocaleString()}</td>
                      <td><span className={`pill pill-${m.status}`}>{m.status}</span></td>
                      <td>{m.administered_by || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {activeTab === 'rounds' && (
        <div>
          <div style={{ marginBottom: '1rem' }}><button className="btn btn-primary" onClick={() => setShowRoundModal(true)}>+ Record Round</button></div>
          {rounds.length === 0 ? <div className="empty-state"><p>No rounds recorded</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Time</th><th>Nurse</th><th>Temp</th><th>HR</th><th>BP</th><th>SpO2</th><th>Pain</th><th>Abnormal</th></tr></thead>
                <tbody>
                  {rounds.map(r => (
                    <tr key={r.id}>
                      <td>{new Date(r.round_time).toLocaleString()}</td>
                      <td>{r.nurse_name}</td>
                      <td>{r.temperature ?? '-'}</td>
                      <td>{r.heart_rate ?? '-'}</td>
                      <td>{r.blood_pressure_systolic && r.blood_pressure_diastolic ? `${r.blood_pressure_systolic}/${r.blood_pressure_diastolic}` : '-'}</td>
                      <td>{r.oxygen_saturation ? `${r.oxygen_saturation}%` : '-'}</td>
                      <td>{r.pain_level ?? '-'}</td>
                      <td>{r.has_abnormal_findings ? <span className="abnormal-indicator" /> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {activeTab === 'discharge' && (
        <div>
          <div style={{ marginBottom: '1rem' }}><button className="btn btn-primary" onClick={() => setShowDischargeModal(true)}>+ Create Discharge Plan</button></div>
          {dischargePlans.length === 0 ? <div className="empty-state"><p>No discharge plans</p></div> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Est. Discharge</th><th>Status</th><th>Insurance</th><th>Follow-up</th></tr></thead>
                <tbody>
                  {dischargePlans.map(d => (
                    <tr key={d.id}>
                      <td>{d.estimated_discharge_date}</td>
                      <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                      <td>{d.insurance_cleared ? '✅ Cleared' : '⏳ Pending'}</td>
                      <td>{d.follow_up_appointments || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {editingPatient && (
        <div className="modal-overlay" onClick={() => setEditingPatient(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="modal-close" onClick={() => setEditingPatient(null)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Diagnosis</label><input value={editingPatient.diagnosis || ''} onChange={e => setEditingPatient({ ...editingPatient, diagnosis: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Acuity</label><select value={editingPatient.acuity_level} onChange={e => setEditingPatient({ ...editingPatient, acuity_level: Number(e.target.value) })}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={editingPatient.status} onChange={e => setEditingPatient({ ...editingPatient, status: e.target.value as PatientResponse['status'] })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Allergies</label><textarea value={editingPatient.allergies || ''} onChange={e => setEditingPatient({ ...editingPatient, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Attending Physician</label><input value={editingPatient.attending_physician || ''} onChange={e => setEditingPatient({ ...editingPatient, attending_physician: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingPatient(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdatePatient}>Save</button></div>
          </div>
        </div>
      )}
      {showMedModal && (
        <div className="modal-overlay" onClick={() => setShowMedModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Schedule Medication</h2><button className="modal-close" onClick={() => setShowMedModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Medication Name *</label><input value={medForm.medication_name} onChange={e => setMedForm({ ...medForm, medication_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Dosage *</label><input value={medForm.dosage} onChange={e => setMedForm({ ...medForm, dosage: e.target.value })} /></div>
                <div className="form-group"><label>Route *</label><select value={medForm.route} onChange={e => setMedForm({ ...medForm, route: e.target.value as MedicationAdministrationCreate['route'] })}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Scheduled Time *</label><input type="datetime-local" value={medForm.scheduled_time} onChange={e => setMedForm({ ...medForm, scheduled_time: e.target.value })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={medForm.notes || ''} onChange={e => setMedForm({ ...medForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowMedModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateMed}>Schedule</button></div>
          </div>
        </div>
      )}
      {showRoundModal && (
        <div className="modal-overlay" onClick={() => setShowRoundModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Nurse Round</h2><button className="modal-close" onClick={() => setShowRoundModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Nurse Name *</label><input value={roundForm.nurse_name} onChange={e => setRoundForm({ ...roundForm, nurse_name: e.target.value })} /></div>
                <div className="form-group"><label>Round Time *</label><input type="datetime-local" value={roundForm.round_time} onChange={e => setRoundForm({ ...roundForm, round_time: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={roundForm.temperature ?? ''} onChange={e => setRoundForm({ ...roundForm, temperature: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={roundForm.heart_rate ?? ''} onChange={e => setRoundForm({ ...roundForm, heart_rate: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" value={roundForm.blood_pressure_systolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" value={roundForm.blood_pressure_diastolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>SpO2 (%)</label><input type="number" value={roundForm.oxygen_saturation ?? ''} onChange={e => setRoundForm({ ...roundForm, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Pain Level (0-10)</label><select value={roundForm.pain_level ?? ''} onChange={e => setRoundForm({ ...roundForm, pain_level: e.target.value ? Number(e.target.value) : null })}><option value="">-</option>{[0,1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Assessment Notes</label><textarea value={roundForm.assessment_notes || ''} onChange={e => setRoundForm({ ...roundForm, assessment_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRoundModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateRound}>Record</button></div>
          </div>
        </div>
      )}
      {showDischargeModal && (
        <div className="modal-overlay" onClick={() => setShowDischargeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Discharge Plan</h2><button className="modal-close" onClick={() => setShowDischargeModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Est. Discharge Date *</label><input type="date" value={dischargeForm.estimated_discharge_date} onChange={e => setDischargeForm({ ...dischargeForm, estimated_discharge_date: e.target.value })} /></div>
              <div className="form-group"><label>Discharge Instructions</label><textarea value={dischargeForm.discharge_instructions || ''} onChange={e => setDischargeForm({ ...dischargeForm, discharge_instructions: e.target.value })} /></div>
              <div className="form-group"><label>Follow-up Appointments</label><textarea value={dischargeForm.follow_up_appointments || ''} onChange={e => setDischargeForm({ ...dischargeForm, follow_up_appointments: e.target.value })} /></div>
              <div className="form-group"><label>Medication Reconciliation</label><textarea value={dischargeForm.medication_reconciliation || ''} onChange={e => setDischargeForm({ ...dischargeForm, medication_reconciliation: e.target.value })} /></div>
              <div className="form-group checkbox-group"><input type="checkbox" checked={dischargeForm.insurance_cleared} onChange={e => setDischargeForm({ ...dischargeForm, insurance_cleared: e.target.checked })} /><label>Insurance Cleared</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDischargeModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDischarge}>Create Plan</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}