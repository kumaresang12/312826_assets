import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_medications, list_rounds, list_discharges, create_medication, create_round, create_discharge, list_beds } from '../api-client';
import type { PatientResponse, PatientUpdate, MedicationResponse, RoundResponse, DischargeResponse, MedicationCreate, RoundCreate, DischargeCreate, BedResponse, MedicationRoute, DischargeDestination } from '../types';
import { MEDICATION_ROUTE_OPTIONS, DISCHARGE_DESTINATION_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [rounds, setRounds] = useState<RoundResponse[]>([]);
  const [discharges, setDischarges] = useState<DischargeResponse[]>([]);
  const [vacantBeds, setVacantBeds] = useState<BedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [medModal, setMedModal] = useState(false);
  const [roundModal, setRoundModal] = useState(false);
  const [dischargeModal, setDischargeModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [medForm, setMedForm] = useState<MedicationCreate>({ patient_id: '', drug_name: '', dose: '', route: 'oral', frequency: '', scheduled_time: '', instructions: '', is_controlled: false });
  const [roundForm, setRoundForm] = useState<RoundCreate>({ patient_id: '', nurse_name: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', abnormal_findings: false });
  const [dischargeForm, setDischargeForm] = useState<DischargeCreate>({ patient_id: '', planned_discharge_date: '', discharge_destination: 'home', follow_up_instructions: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, m, r, d, b] = await Promise.all([
        get_patient(id),
        list_medications({ patient_id: id, page_size: 100 }),
        list_rounds({ patient_id: id, page_size: 100 }),
        list_discharges({ patient_id: id, page_size: 100 }),
        list_beds({ status: 'vacant', page_size: 100 }),
      ]);
      setPatient(p);
      setMedications(m.items);
      setRounds(r.items);
      setDischarges(d.items);
      setVacantBeds(b.items);
      setEditForm({ admission_diagnosis: p.admission_diagnosis, allergies: p.allergies, bed_id: p.bed_id, acuity_level: p.acuity_level, status: p.status });
      setMedForm(f => ({ ...f, patient_id: id }));
      setRoundForm(f => ({ ...f, patient_id: id }));
      setDischargeForm(f => ({ ...f, patient_id: id }));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdatePatient = async () => {
    if (!id) return;
    try {
      await update_patient(id, editForm);
      setEditModal(false);
      setToast('Patient updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAddMedication = async () => {
    try {
      await create_medication(medForm);
      setMedModal(false);
      setMedForm({ patient_id: id!, drug_name: '', dose: '', route: 'oral', frequency: '', scheduled_time: '', instructions: '', is_controlled: false });
      setToast('Medication added');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAddRound = async () => {
    try {
      await create_round(roundForm);
      setRoundModal(false);
      setRoundForm({ patient_id: id!, nurse_name: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', abnormal_findings: false });
      setToast('Round recorded');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAddDischarge = async () => {
    try {
      await create_discharge(dischargeForm);
      setDischargeModal(false);
      setDischargeForm({ patient_id: id!, planned_discharge_date: '', discharge_destination: 'home', follow_up_instructions: '' });
      setToast('Discharge plan created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const formatDateTime = (d: string) => new Date(d).toLocaleString();
  if (loading) return <div className="loading">Loading patient...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return <div className="empty-state">Patient not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.full_name}</h1>
          <span className={`pill pill-${patient.status}`}>{patient.status}</span>
        </div>
        <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit Patient</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>MRN</label><span>{patient.medical_record_number}</span></div>
          <div className="detail-item"><label>Date of Birth</label><span>{formatDate(patient.date_of_birth)}</span></div>
          <div className="detail-item"><label>Ward</label><span>{patient.ward || '-'}</span></div>
          <div className="detail-item"><label>Bed</label><span>{patient.bed_number || '-'}</span></div>
          <div className="detail-item"><label>Acuity Level</label><span className={`pill pill-${patient.acuity_level <= 2 ? 'low' : patient.acuity_level === 3 ? 'medium' : patient.acuity_level === 4 ? 'high' : 'critical'}`}>{patient.acuity_level}</span></div>
          <div className="detail-item"><label>Admitted</label><span>{formatDateTime(patient.admission_date)}</span></div>
          <div className="detail-item"><label>Diagnosis</label><span>{patient.admission_diagnosis}</span></div>
          <div className="detail-item"><label>Allergies</label><span>{patient.allergies || 'None'}</span></div>
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Medications ({medications.length})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setMedModal(true)}>+ Add Medication</button>
        </div>
        <div className="card">
          {medications.length === 0 ? <div className="empty-state">No medications</div> : (
            <table className="data-table">
              <thead><tr><th>Drug</th><th>Dose</th><th>Route</th><th>Scheduled</th><th>Status</th></tr></thead>
              <tbody>
                {medications.map(m => (
                  <tr key={m.id}>
                    <td>{m.drug_name}</td>
                    <td>{m.dose}</td>
                    <td>{m.route}</td>
                    <td>{formatDateTime(m.scheduled_time)}</td>
                    <td><span className={`pill pill-${m.status}`}>{m.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Rounds ({rounds.length})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setRoundModal(true)}>+ Record Round</button>
        </div>
        <div className="card">
          {rounds.length === 0 ? <div className="empty-state">No rounds recorded</div> : (
            <table className="data-table">
              <thead><tr><th>Time</th><th>Nurse</th><th>BP</th><th>HR</th><th>SpO2</th><th>Findings</th></tr></thead>
              <tbody>
                {rounds.map(r => (
                  <tr key={r.id}>
                    <td>{formatDateTime(r.round_time)}</td>
                    <td>{r.nurse_name}</td>
                    <td>{r.blood_pressure || '-'}</td>
                    <td>{r.heart_rate ?? '-'}</td>
                    <td>{r.oxygen_saturation !== null ? `${r.oxygen_saturation}%` : '-'}</td>
                    <td><span className={`pill ${r.abnormal_findings ? 'pill-missed' : 'pill-vacant'}`}>{r.abnormal_findings ? 'Abnormal' : 'Normal'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Discharge Plans ({discharges.length})</h3>
          {discharges.length === 0 && <button className="btn btn-sm btn-primary" onClick={() => setDischargeModal(true)}>Create Discharge Plan</button>}
        </div>
        <div className="card">
          {discharges.length === 0 ? <div className="empty-state">No discharge plan</div> : (
            <table className="data-table">
              <thead><tr><th>Planned Date</th><th>Destination</th><th>Status</th><th>Med Recon</th><th>Insurance</th></tr></thead>
              <tbody>
                {discharges.map(d => (
                  <tr key={d.id}>
                    <td>{formatDate(d.planned_discharge_date)}</td>
                    <td>{d.discharge_destination}</td>
                    <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                    <td>{d.medication_reconciliation_complete ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span>}</td>
                    <td>{d.insurance_cleared ? <span className="icon-check">✓</span> : <span className="icon-x">✗</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Patient</h2><button className="btn-icon" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Admission Diagnosis</label><textarea value={editForm.admission_diagnosis || ''} onChange={e => setEditForm({ ...editForm, admission_diagnosis: e.target.value })} /></div>
              <div className="form-group"><label>Allergies</label><input type="text" value={editForm.allergies || ''} onChange={e => setEditForm({ ...editForm, allergies: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group">
                  <label>Bed</label>
                  <select value={editForm.bed_id || ''} onChange={e => setEditForm({ ...editForm, bed_id: e.target.value || null })}>
                    <option value="">No bed</option>
                    {patient.bed_id && <option value={patient.bed_id}>{patient.bed_number} (current)</option>}
                    {vacantBeds.map(b => <option key={b.id} value={b.id}>{b.bed_number} - {b.ward}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Acuity Level</label>
                  <select value={editForm.acuity_level} onChange={e => setEditForm({ ...editForm, acuity_level: Number(e.target.value) })}>
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdatePatient}>Update</button>
            </div>
          </div>
        </div>
      )}
      {medModal && (
        <div className="modal-overlay" onClick={() => setMedModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add Medication</h2><button className="btn-icon" onClick={() => setMedModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Drug Name</label><input type="text" value={medForm.drug_name} onChange={e => setMedForm({ ...medForm, drug_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Dose</label><input type="text" value={medForm.dose} onChange={e => setMedForm({ ...medForm, dose: e.target.value })} /></div>
                <div className="form-group"><label className="required">Route</label><select value={medForm.route} onChange={e => setMedForm({ ...medForm, route: e.target.value as MedicationRoute })}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Frequency</label><input type="text" value={medForm.frequency} onChange={e => setMedForm({ ...medForm, frequency: e.target.value })} /></div>
                <div className="form-group"><label className="required">Scheduled Time</label><input type="datetime-local" value={medForm.scheduled_time} onChange={e => setMedForm({ ...medForm, scheduled_time: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Instructions</label><textarea value={medForm.instructions || ''} onChange={e => setMedForm({ ...medForm, instructions: e.target.value })} /></div>
              <div className="form-group"><label><input type="checkbox" checked={medForm.is_controlled} onChange={e => setMedForm({ ...medForm, is_controlled: e.target.checked })} /> Controlled Substance</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setMedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMedication}>Add</button>
            </div>
          </div>
        </div>
      )}
      {roundModal && (
        <div className="modal-overlay" onClick={() => setRoundModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Record Round</h2><button className="btn-icon" onClick={() => setRoundModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Nurse Name</label><input type="text" value={roundForm.nurse_name} onChange={e => setRoundForm({ ...roundForm, nurse_name: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Temperature</label><input type="number" step="0.1" value={roundForm.temperature ?? ''} onChange={e => setRoundForm({ ...roundForm, temperature: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={roundForm.heart_rate ?? ''} onChange={e => setRoundForm({ ...roundForm, heart_rate: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" value={roundForm.blood_pressure_systolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" value={roundForm.blood_pressure_diastolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Respiratory Rate</label><input type="number" value={roundForm.respiratory_rate ?? ''} onChange={e => setRoundForm({ ...roundForm, respiratory_rate: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>O2 Saturation</label><input type="number" value={roundForm.oxygen_saturation ?? ''} onChange={e => setRoundForm({ ...roundForm, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-group"><label>Pain Level (0-10)</label><select value={roundForm.pain_level ?? ''} onChange={e => setRoundForm({ ...roundForm, pain_level: e.target.value ? Number(e.target.value) : null })}><option value="">Not assessed</option>{[0,1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              <div className="form-group"><label>Assessment Notes</label><textarea value={roundForm.assessment_notes || ''} onChange={e => setRoundForm({ ...roundForm, assessment_notes: e.target.value })} /></div>
              <div className="form-group"><label><input type="checkbox" checked={roundForm.abnormal_findings} onChange={e => setRoundForm({ ...roundForm, abnormal_findings: e.target.checked })} /> Abnormal Findings</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRoundModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddRound}>Record</button>
            </div>
          </div>
        </div>
      )}
      {dischargeModal && (
        <div className="modal-overlay" onClick={() => setDischargeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Create Discharge Plan</h2><button className="btn-icon" onClick={() => setDischargeModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">Planned Discharge Date</label><input type="date" value={dischargeForm.planned_discharge_date} onChange={e => setDischargeForm({ ...dischargeForm, planned_discharge_date: e.target.value })} /></div>
                <div className="form-group"><label>Destination</label><select value={dischargeForm.discharge_destination} onChange={e => setDischargeForm({ ...dischargeForm, discharge_destination: e.target.value as DischargeDestination })}>{DISCHARGE_DESTINATION_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Follow-up Instructions</label><textarea value={dischargeForm.follow_up_instructions || ''} onChange={e => setDischargeForm({ ...dischargeForm, follow_up_instructions: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDischargeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddDischarge}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}