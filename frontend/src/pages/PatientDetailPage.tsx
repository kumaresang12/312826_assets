import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, update_patient_triage, list_medications, list_handoffs, list_beds, assign_patient_to_bed } from '../api-client';
import type { PatientResponse, PatientUpdate, TriageUpdate, MedicationOrderResponse, HandoffResponse, BedResponse, PatientStatus } from '../types';
import { PATIENT_STATUS_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [handoffs, setHandoffs] = useState<HandoffResponse[]>([]);
  const [beds, setBeds] = useState<BedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'vitals' | 'medications' | 'handoffs'>('vitals');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriageModal, setShowTriageModal] = useState(false);
  const [showBedModal, setShowBedModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [triageForm, setTriageForm] = useState<TriageUpdate>({ triage_level: 3 });
  const [selectedBedId, setSelectedBedId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, m, h, b] = await Promise.all([
          get_patient(id),
          list_medications({ patient_id: id }),
          list_handoffs({ patient_id: id }),
          list_beds({ status: 'available' }),
        ]);
        setPatient(p);
        setMedications(m.items);
        setHandoffs(h.items);
        setBeds(b.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleEdit = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(patient.id, editForm);
      setPatient(updated);
      showToast('Patient updated', 'success');
      setShowEditModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleTriage = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      const updated = await update_patient_triage(patient.id, triageForm);
      setPatient(updated);
      showToast('Triage updated', 'success');
      setShowTriageModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleAssignBed = async () => {
    if (!patient || !selectedBedId) return;
    setSubmitting(true);
    try {
      await assign_patient_to_bed(selectedBedId, patient.id);
      const updated = await get_patient(patient.id);
      setPatient(updated);
      showToast('Bed assigned', 'success');
      setShowBedModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const openEditModal = () => {
    if (!patient) return;
    setEditForm({ first_name: patient.first_name, last_name: patient.last_name, chief_complaint: patient.chief_complaint, allergies: patient.allergies || '', status: patient.status });
    setShowEditModal(true);
  };
  const openTriageModal = () => {
    if (!patient) return;
    setTriageForm({ triage_level: patient.triage_level, triage_notes: patient.triage_notes || '', heart_rate: patient.heart_rate || undefined, blood_pressure_systolic: patient.blood_pressure_systolic || undefined, blood_pressure_diastolic: patient.blood_pressure_diastolic || undefined, temperature: patient.temperature || undefined, respiratory_rate: patient.respiratory_rate || undefined, oxygen_saturation: patient.oxygen_saturation || undefined });
    setShowTriageModal(true);
  };
  if (loading) return <div className="loading"><div className="spinner" />Loading patient...</div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!patient) return <div className="card"><div className="card-body">Patient not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          <span className={`pill pill-triage-${patient.triage_level}`}>ESI {patient.triage_level}</span>
          <span className={`pill pill-${patient.status}`}>{patient.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit Patient</button>
          <button className="btn btn-secondary" onClick={openTriageModal}>Update Triage</button>
          {!patient.bed_id && <button className="btn btn-primary" onClick={() => setShowBedModal(true)}>Assign Bed</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{patient.date_of_birth}</div></div>
            <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
            <div className="detail-item"><div className="detail-label">Arrival Time</div><div className="detail-value">{new Date(patient.arrival_time).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Bed</div><div className="detail-value">{patient.bed_number || '—'}</div></div>
            <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || 'None recorded'}</div></div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Chief Complaint</div>
            <div className="detail-value">{patient.chief_complaint}</div>
          </div>
          {patient.triage_notes && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Triage Notes</div>
              <div className="detail-value">{patient.triage_notes}</div>
            </div>
          )}
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${activeTab === 'vitals' ? 'active' : ''}`} onClick={() => setActiveTab('vitals')}>Vitals</button>
        <button className={`tab ${activeTab === 'medications' ? 'active' : ''}`} onClick={() => setActiveTab('medications')}>Medications ({medications.length})</button>
        <button className={`tab ${activeTab === 'handoffs' ? 'active' : ''}`} onClick={() => setActiveTab('handoffs')}>Handoffs ({handoffs.length})</button>
      </div>
      {activeTab === 'vitals' && (
        <div className="card">
          <div className="card-body">
            <div className="vitals-grid">
              <div className="vital-card"><div className="vital-value">{patient.heart_rate ?? '—'}</div><div className="vital-label">Heart Rate (bpm)</div></div>
              <div className="vital-card"><div className="vital-value">{patient.blood_pressure_systolic && patient.blood_pressure_diastolic ? `${patient.blood_pressure_systolic}/${patient.blood_pressure_diastolic}` : '—'}</div><div className="vital-label">Blood Pressure</div></div>
              <div className="vital-card"><div className="vital-value">{patient.temperature ?? '—'}</div><div className="vital-label">Temp (°F)</div></div>
              <div className="vital-card"><div className="vital-value">{patient.respiratory_rate ?? '—'}</div><div className="vital-label">Resp Rate</div></div>
              <div className="vital-card"><div className="vital-value">{patient.oxygen_saturation ?? '—'}</div><div className="vital-label">O2 Sat (%)</div></div>
              <div className="vital-card"><div className="vital-value">{patient.triage_level}</div><div className="vital-label">ESI Level</div></div>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'medications' && (
        <div className="card">
          <div className="card-body">
            {medications.length === 0 ? <div className="empty-state"><div className="empty-state-text">No medications ordered</div></div> : (
              <table>
                <thead><tr><th>Medication</th><th>Dosage</th><th>Route</th><th>Frequency</th><th>Status</th><th>Ordered By</th></tr></thead>
                <tbody>
                  {medications.map(m => (
                    <tr key={m.id}>
                      <td>{m.medication_name}</td>
                      <td>{m.dosage}</td>
                      <td>{m.route}</td>
                      <td>{m.frequency}</td>
                      <td><span className={`pill pill-${m.status}`}>{m.status}</span></td>
                      <td>{m.ordered_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      {activeTab === 'handoffs' && (
        <div className="card">
          <div className="card-body">
            {handoffs.length === 0 ? <div className="empty-state"><div className="empty-state-text">No handoffs recorded</div></div> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {handoffs.map(h => (
                  <div key={h.id} style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span><strong>{h.from_provider}</strong> → <strong>{h.to_provider}</strong></span>
                      <span className={`pill pill-${h.status}`}>{h.status}</span>
                    </div>
                    <div className="sbar-section"><div className="sbar-label">Situation</div><div className="sbar-content">{h.situation}</div></div>
                    <div className="sbar-section"><div className="sbar-label">Background</div><div className="sbar-content">{h.background}</div></div>
                    <div className="sbar-section"><div className="sbar-label">Assessment</div><div className="sbar-content">{h.assessment}</div></div>
                    <div className="sbar-section"><div className="sbar-label">Recommendation</div><div className="sbar-content">{h.recommendation}</div></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {showEditModal && (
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
      {showTriageModal && (
        <div className="modal-overlay" onClick={() => setShowTriageModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Update Triage</span><button className="modal-close" onClick={() => setShowTriageModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Triage Level (ESI)</label><select className="form-select" value={triageForm.triage_level} onChange={(e) => setTriageForm({ ...triageForm, triage_level: Number(e.target.value) })}>{[1,2,3,4,5].map(l => <option key={l} value={l}>ESI {l}</option>)}</select></div>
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
      {showBedModal && (
        <div className="modal-overlay" onClick={() => setShowBedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Assign Bed</span><button className="modal-close" onClick={() => setShowBedModal(false)}>&times;</button></div>
            <div className="modal-body">
              {beds.length === 0 ? <div className="empty-state"><div className="empty-state-text">No available beds</div></div> : (
                <div className="form-group">
                  <label>Select Bed</label>
                  <select className="form-select" value={selectedBedId} onChange={(e) => setSelectedBedId(e.target.value)}>
                    <option value="">Select a bed...</option>
                    {beds.map(b => <option key={b.id} value={b.id}>{b.bed_number} - {b.zone} ({b.bed_type})</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssignBed} disabled={submitting || !selectedBedId}>{submitting ? 'Assigning...' : 'Assign Bed'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}