import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_medications, create_medication, list_rounds, create_round } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Patient, PatientUpdate, Medication, MedicationCreate, MedicationStatus, MedicationRoute, Round, RoundCreate } from '../types';
import { MEDICATION_ROUTE_OPTIONS } from '../types';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [roundModalOpen, setRoundModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [medForm, setMedForm] = useState<MedicationCreate>({ patient_id: '', drug_name: '', dosage: '', route: 'oral', scheduled_time: '', is_controlled: false, notes: '' });
  const [roundForm, setRoundForm] = useState<RoundCreate>({ patient_id: '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [p, m, r] = await Promise.all([
          get_patient(id),
          list_medications({ patient_id: id, page_size: 100 }),
          list_rounds({ patient_id: id, page_size: 100 })
        ]);
        setPatient(p);
        setMedications(m.items);
        setRounds(r.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!patient) return;
    setEditForm({ diagnosis: patient.diagnosis, allergies: patient.allergies, acuity_level: patient.acuity_level, attending_physician: patient.attending_physician });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, editForm);
      setPatient(updated);
      setToast('Patient updated successfully');
      setEditModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openMedModal = () => {
    if (!id) return;
    setMedForm({ patient_id: id, drug_name: '', dosage: '', route: 'oral', scheduled_time: '', is_controlled: false, notes: '' });
    setMedModalOpen(true);
  };

  const handleMedSubmit = async () => {
    setSaving(true);
    try {
      await create_medication(medForm);
      const m = await list_medications({ patient_id: id, page_size: 100 });
      setMedications(m.items);
      setToast('Medication scheduled successfully');
      setMedModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openRoundModal = () => {
    if (!id) return;
    setRoundForm({ patient_id: id, nurse_name: '', round_time: new Date().toISOString().slice(0, 16), temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '' });
    setRoundModalOpen(true);
  };

  const handleRoundSubmit = async () => {
    setSaving(true);
    try {
      await create_round({ ...roundForm, round_time: new Date(roundForm.round_time).toISOString() });
      const r = await list_rounds({ patient_id: id, page_size: 100 });
      setRounds(r.items);
      setToast('Round documented successfully');
      setRoundModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const getMedStatusPill = (status: MedicationStatus) => {
    const classes: Record<MedicationStatus, string> = {
      scheduled: 'pill pill-info',
      administered: 'pill pill-success',
      missed: 'pill pill-danger',
      held: 'pill pill-warning'
    };
    return <span className={classes[status]}>{status}</span>;
  };

  const medColumns: Column<Medication>[] = [
    { key: 'drug_name', header: 'Drug', render: (v, row) => <span>{String(v)}{row.is_controlled && <span className="controlled-icon" title="Controlled">🔒</span>}</span> },
    { key: 'dosage', header: 'Dosage' },
    { key: 'route', header: 'Route' },
    { key: 'scheduled_time', header: 'Scheduled', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'status', header: 'Status', render: (v) => getMedStatusPill(v as MedicationStatus) }
  ];

  const roundColumns: Column<Round>[] = [
    { key: 'round_time', header: 'Time', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'nurse_name', header: 'Nurse' },
    { key: 'temperature', header: 'Temp', render: (v) => v ? `${v}°F` : '-' },
    { key: 'heart_rate', header: 'HR', render: (v) => v ? `${v} bpm` : '-' },
    { key: 'oxygen_saturation', header: 'SpO2', render: (v) => v ? `${v}%` : '-' },
    { key: 'has_alerts', header: 'Alert', render: (v) => v ? <span className="alert-icon">⚠️</span> : '-' }
  ];

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (!patient) {
    return <div className="card"><div className="card-body">Patient not found</div></div>;
  }

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          <p style={{ color: 'var(--gray-500)' }}>MRN: {patient.mrn}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Patient</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-info">
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{patient.date_of_birth}</div></div>
            <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${patient.status === 'admitted' ? 'success' : patient.status === 'discharged' ? 'gray' : 'warning'}`}>{patient.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Acuity Level</div><div className="detail-value">{patient.acuity_level}</div></div>
            <div className="detail-item"><div className="detail-label">Bed</div><div className="detail-value">{patient.bed_number || 'Not assigned'}</div></div>
            <div className="detail-item"><div className="detail-label">Attending Physician</div><div className="detail-value">{patient.attending_physician}</div></div>
            <div className="detail-item"><div className="detail-label">Diagnosis</div><div className="detail-value">{patient.diagnosis}</div></div>
            <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || 'None'}</div></div>
            <div className="detail-item"><div className="detail-label">Admission Date</div><div className="detail-value">{new Date(patient.admission_date).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">Medications</h2>
          <button className="btn btn-primary btn-sm" onClick={openMedModal}>+ Add Medication</button>
        </div>
        <DataTable data={medications} columns={medColumns} keyExtractor={m => m.id} />
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Nurse Rounds</h2>
          <button className="btn btn-primary btn-sm" onClick={openRoundModal}>+ Add Round</button>
        </div>
        <DataTable data={rounds} columns={roundColumns} keyExtractor={r => r.id} />
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Diagnosis</label>
                <textarea className="form-textarea" value={editForm.diagnosis || ''} onChange={e => setEditForm({ ...editForm, diagnosis: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <input className="form-input" value={editForm.allergies || ''} onChange={e => setEditForm({ ...editForm, allergies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Acuity Level</label>
                <select className="form-select" value={editForm.acuity_level || 1} onChange={e => setEditForm({ ...editForm, acuity_level: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Attending Physician</label>
                <input className="form-input" value={editForm.attending_physician || ''} onChange={e => setEditForm({ ...editForm, attending_physician: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {medModalOpen && (
        <div className="modal-overlay" onClick={() => setMedModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Schedule Medication</h2>
              <button className="modal-close" onClick={() => setMedModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Drug Name</label>
                <input className="form-input" value={medForm.drug_name} onChange={e => setMedForm({ ...medForm, drug_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Dosage</label>
                <input className="form-input" value={medForm.dosage} onChange={e => setMedForm({ ...medForm, dosage: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Route</label>
                <select className="form-select" value={medForm.route} onChange={e => setMedForm({ ...medForm, route: e.target.value as MedicationRoute })}>
                  {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Scheduled Time</label>
                <input className="form-input" type="datetime-local" value={medForm.scheduled_time} onChange={e => setMedForm({ ...medForm, scheduled_time: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={medForm.is_controlled} onChange={e => setMedForm({ ...medForm, is_controlled: e.target.checked })} />
                  Controlled Substance
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={medForm.notes || ''} onChange={e => setMedForm({ ...medForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setMedModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleMedSubmit} disabled={saving}>{saving ? 'Saving...' : 'Schedule'}</button>
            </div>
          </div>
        </div>
      )}
      {roundModalOpen && (
        <div className="modal-overlay" onClick={() => setRoundModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Document Round</h2>
              <button className="modal-close" onClick={() => setRoundModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Nurse Name</label>
                <input className="form-input" value={roundForm.nurse_name} onChange={e => setRoundForm({ ...roundForm, nurse_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Round Time</label>
                <input className="form-input" type="datetime-local" value={roundForm.round_time} onChange={e => setRoundForm({ ...roundForm, round_time: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Temperature (°F)</label>
                <input className="form-input" type="number" step="0.1" value={roundForm.temperature ?? ''} onChange={e => setRoundForm({ ...roundForm, temperature: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">BP Systolic</label>
                  <input className="form-input" type="number" value={roundForm.blood_pressure_systolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">BP Diastolic</label>
                  <input className="form-input" type="number" value={roundForm.blood_pressure_diastolic ?? ''} onChange={e => setRoundForm({ ...roundForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Heart Rate (bpm)</label>
                <input className="form-input" type="number" value={roundForm.heart_rate ?? ''} onChange={e => setRoundForm({ ...roundForm, heart_rate: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Respiratory Rate</label>
                <input className="form-input" type="number" value={roundForm.respiratory_rate ?? ''} onChange={e => setRoundForm({ ...roundForm, respiratory_rate: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Oxygen Saturation (%)</label>
                <input className="form-input" type="number" value={roundForm.oxygen_saturation ?? ''} onChange={e => setRoundForm({ ...roundForm, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pain Level (0-10)</label>
                <select className="form-select" value={roundForm.pain_level ?? ''} onChange={e => setRoundForm({ ...roundForm, pain_level: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Select</option>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assessment Notes</label>
                <textarea className="form-textarea" value={roundForm.assessment_notes || ''} onChange={e => setRoundForm({ ...roundForm, assessment_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRoundModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRoundSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}