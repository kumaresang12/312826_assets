import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_consultation, update_consultation, add_vitals, create_prescription, list_medications } from '../api-client';
import type { ConsultationResponse, ConsultationUpdate, VitalsCreate, PrescriptionCreate, MedicationResponse } from '../types';
export default function VitalsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [consultation, setConsultation] = useState<ConsultationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [autoSaved, setAutoSaved] = useState(false);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [showPrescModal, setShowPrescModal] = useState(false);
  const [vitalsForm, setVitalsForm] = useState<VitalsCreate>({});
  const [prescForm, setPrescForm] = useState<PrescriptionCreate>({ patient_id: '', medication_id: '', dosage: '', frequency: '', quantity: 1 });
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [notes, setNotes] = useState<ConsultationUpdate>({});
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    if (!id) return;
    try {
      const data = await get_consultation(id);
      setConsultation(data);
      setNotes({ subjective_notes: data.subjective_notes, objective_notes: data.objective_notes, assessment: data.assessment, plan: data.plan, diagnosis_codes: data.diagnosis_codes });
      setPrescForm(f => ({ ...f, patient_id: data.patient_id, consultation_id: id }));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    const loadMeds = async () => { try { const m = await list_medications({ page_size: 100 }); setMedications(m.items); } catch (e) { console.error(e); } };
    loadMeds();
  }, []);
  const handleNotesChange = (field: keyof ConsultationUpdate, value: string) => {
    setNotes(n => ({ ...n, [field]: value }));
    setAutoSaved(false);
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(async () => {
      if (!id) return;
      try { await update_consultation(id, { ...notes, [field]: value }); setAutoSaved(true); }
      catch (e) { setToast((e as Error).message); }
    }, 2000);
  };
  const handleStatusChange = async (status: ConsultationUpdate['status']) => {
    if (!id) return;
    try { await update_consultation(id, { status }); setToast('Status updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleAddVitals = async () => {
    if (!id) return;
    try { await add_vitals(id, vitalsForm); setToast('Vitals added'); setShowVitalsModal(false); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleAddPresc = async () => {
    try { await create_prescription(prescForm); setToast('Prescription created'); setShowPrescModal(false); }
    catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { scheduled: 'pill-blue', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error || !consultation) return <div className="empty-state">Error: {error || 'Consultation not found'}</div>;
  const c = consultation;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/consultations')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">Consultation {c.consultation_number}</h1>
          <div className="detail-subtitle">{c.patient_name} • {c.visit_type.replace('_', ' ')} • {getStatusPill(c.status)}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {c.status === 'scheduled' && <button className="btn btn-primary" onClick={() => handleStatusChange('in_progress')}>Start Consultation</button>}
          {c.status === 'in_progress' && <button className="btn btn-primary" onClick={() => handleStatusChange('completed')}>Complete Consultation</button>}
          <button className="btn btn-secondary" onClick={() => setShowVitalsModal(true)}>Add Vitals</button>
          <button className="btn btn-secondary" onClick={() => setShowPrescModal(true)}>Add Prescription</button>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="info-section">
              <h3>Consultation Details</h3>
              <div className="info-row"><span className="info-label">Chief Complaint</span><span className="info-value">{c.chief_complaint}</span></div>
              <div className="info-row"><span className="info-label">Scheduled</span><span className="info-value">{c.scheduled_at ? new Date(c.scheduled_at).toLocaleString() : '-'}</span></div>
              <div className="info-row"><span className="info-label">Created</span><span className="info-value">{new Date(c.created_at).toLocaleString()}</span></div>
            </div>
          </div>
          {c.vitals && (
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>Vitals</h3>
              <div className="vitals-grid">
                {c.vitals.blood_pressure_systolic && <div className="vital-item"><div className="vital-value">{c.vitals.blood_pressure_systolic}/{c.vitals.blood_pressure_diastolic}</div><div className="vital-label">Blood Pressure</div></div>}
                {c.vitals.heart_rate && <div className="vital-item"><div className="vital-value">{c.vitals.heart_rate}</div><div className="vital-label">Heart Rate (bpm)</div></div>}
                {c.vitals.temperature && <div className="vital-item"><div className="vital-value">{c.vitals.temperature}°F</div><div className="vital-label">Temperature</div></div>}
                {c.vitals.oxygen_saturation && <div className="vital-item"><div className="vital-value">{c.vitals.oxygen_saturation}%</div><div className="vital-label">O2 Saturation</div></div>}
                {c.vitals.respiratory_rate && <div className="vital-item"><div className="vital-value">{c.vitals.respiratory_rate}</div><div className="vital-label">Resp. Rate</div></div>}
                {c.vitals.weight && <div className="vital-item"><div className="vital-value">{c.vitals.weight} kg</div><div className="vital-label">Weight</div></div>}
                {c.vitals.height && <div className="vital-item"><div className="vital-value">{c.vitals.height} cm</div><div className="vital-label">Height</div></div>}
              </div>
            </div>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>SOAP Notes {autoSaved && <span className="auto-save">✓ Auto-saved</span>}</h3>
          <div className="soap-section">
            <h4>Subjective</h4>
            <textarea value={notes.subjective_notes || ''} onChange={e => handleNotesChange('subjective_notes', e.target.value)} placeholder="Patient's subjective experience..." style={{ width: '100%' }} />
          </div>
          <div className="soap-section">
            <h4>Objective</h4>
            <textarea value={notes.objective_notes || ''} onChange={e => handleNotesChange('objective_notes', e.target.value)} placeholder="Objective findings..." style={{ width: '100%' }} />
          </div>
          <div className="soap-section">
            <h4>Assessment</h4>
            <textarea value={notes.assessment || ''} onChange={e => handleNotesChange('assessment', e.target.value)} placeholder="Assessment/Diagnosis..." style={{ width: '100%' }} />
          </div>
          <div className="soap-section">
            <h4>Plan</h4>
            <textarea value={notes.plan || ''} onChange={e => handleNotesChange('plan', e.target.value)} placeholder="Treatment plan..." style={{ width: '100%' }} />
          </div>
          <div className="soap-section">
            <h4>Diagnosis Codes</h4>
            <input value={notes.diagnosis_codes || ''} onChange={e => handleNotesChange('diagnosis_codes', e.target.value)} placeholder="ICD-10 codes..." style={{ width: '100%' }} />
          </div>
        </div>
      </div>
      {showVitalsModal && (
        <div className="modal-overlay" onClick={() => setShowVitalsModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Vitals</h2><button className="icon-btn" onClick={() => setShowVitalsModal(false)}>✕</button></div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label>BP Systolic</label><input type="number" value={vitalsForm.blood_pressure_systolic || ''} onChange={e => setVitalsForm({ ...vitalsForm, blood_pressure_systolic: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" value={vitalsForm.blood_pressure_diastolic || ''} onChange={e => setVitalsForm({ ...vitalsForm, blood_pressure_diastolic: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={vitalsForm.heart_rate || ''} onChange={e => setVitalsForm({ ...vitalsForm, heart_rate: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={vitalsForm.temperature || ''} onChange={e => setVitalsForm({ ...vitalsForm, temperature: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>O2 Saturation (%)</label><input type="number" value={vitalsForm.oxygen_saturation || ''} onChange={e => setVitalsForm({ ...vitalsForm, oxygen_saturation: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>Respiratory Rate</label><input type="number" value={vitalsForm.respiratory_rate || ''} onChange={e => setVitalsForm({ ...vitalsForm, respiratory_rate: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>Weight (kg)</label><input type="number" step="0.1" value={vitalsForm.weight || ''} onChange={e => setVitalsForm({ ...vitalsForm, weight: Number(e.target.value) || undefined })} /></div>
                <div className="form-group"><label>Height (cm)</label><input type="number" step="0.1" value={vitalsForm.height || ''} onChange={e => setVitalsForm({ ...vitalsForm, height: Number(e.target.value) || undefined })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVitalsModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddVitals}>Save Vitals</button></div>
          </div>
        </div>
      )}
      {showPrescModal && (
        <div className="modal-overlay" onClick={() => setShowPrescModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Prescription</h2><button className="icon-btn" onClick={() => setShowPrescModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Medication</label><select value={prescForm.medication_id} onChange={e => setPrescForm({ ...prescForm, medication_id: e.target.value })}><option value="">Select...</option>{medications.filter(m => m.is_active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="required">Dosage</label><input value={prescForm.dosage} onChange={e => setPrescForm({ ...prescForm, dosage: e.target.value })} /></div>
              <div className="form-group"><label className="required">Frequency</label><input value={prescForm.frequency} onChange={e => setPrescForm({ ...prescForm, frequency: e.target.value })} /></div>
              <div className="form-group"><label className="required">Quantity</label><input type="number" min="1" value={prescForm.quantity} onChange={e => setPrescForm({ ...prescForm, quantity: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Refills</label><input type="number" min="0" max="12" value={prescForm.refills || 0} onChange={e => setPrescForm({ ...prescForm, refills: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Instructions</label><textarea value={prescForm.instructions || ''} onChange={e => setPrescForm({ ...prescForm, instructions: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPrescModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddPresc}>Create</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}