import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient_summary, update_patient, create_consultation, create_prescription, list_medications } from '../api-client';
import type { PatientSummary, PatientUpdate, ConsultationCreate, PrescriptionCreate, MedicationResponse } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, VISIT_TYPE_OPTIONS } from '../types';
export default function SummaryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<PatientSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'consultations' | 'prescriptions'>('consultations');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [showPrescModal, setShowPrescModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [consultForm, setConsultForm] = useState<ConsultationCreate>({ patient_id: '', visit_type: 'routine', chief_complaint: '' });
  const [prescForm, setPrescForm] = useState<PrescriptionCreate>({ patient_id: '', medication_id: '', dosage: '', frequency: '', quantity: 1 });
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const loadData = async () => {
    if (!id) return;
    try {
      const data = await get_patient_summary(id);
      setSummary(data);
      setEditForm({ first_name: data.patient.first_name, last_name: data.patient.last_name, phone: data.patient.phone, email: data.patient.email, address: data.patient.address, allergies: data.patient.allergies, medical_conditions: data.patient.medical_conditions, status: data.patient.status, emergency_contact_name: data.patient.emergency_contact_name, emergency_contact_phone: data.patient.emergency_contact_phone });
      setConsultForm(f => ({ ...f, patient_id: id }));
      setPrescForm(f => ({ ...f, patient_id: id }));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    const loadMeds = async () => {
      try { const m = await list_medications({ page_size: 100 }); setMedications(m.items); }
      catch (e) { console.error(e); }
    };
    loadMeds();
  }, []);
  const handleUpdatePatient = async () => {
    if (!id) return;
    try {
      await update_patient(id, editForm);
      setToast('Patient updated');
      setShowEditModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreateConsult = async () => {
    try {
      const newC = await create_consultation(consultForm);
      setToast('Consultation created');
      setShowConsultModal(false);
      navigate(`/consultations/${newC.id}`);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleCreatePresc = async () => {
    try {
      await create_prescription(prescForm);
      setToast('Prescription created');
      setShowPrescModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red', scheduled: 'pill-blue', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red', expired: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error || !summary) return <div className="empty-state">Error: {error || 'Patient not found'}</div>;
  const p = summary.patient;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/patients')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{p.first_name} {p.last_name}</h1>
          <div className="detail-subtitle">MRN: {p.mrn} • {getStatusPill(p.status)}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowConsultModal(true)}>New Consultation</button>
          <button className="btn btn-primary" onClick={() => setShowPrescModal(true)}>New Prescription</button>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card">
            <div className="info-section">
              <h3>Patient Information</h3>
              <div className="info-row"><span className="info-label">Date of Birth</span><span className="info-value">{new Date(p.date_of_birth).toLocaleDateString()}</span></div>
              <div className="info-row"><span className="info-label">Gender</span><span className="info-value">{p.gender}</span></div>
              <div className="info-row"><span className="info-label">Phone</span><span className="info-value">{p.phone}</span></div>
              <div className="info-row"><span className="info-label">Email</span><span className="info-value">{p.email || '-'}</span></div>
              <div className="info-row"><span className="info-label">Address</span><span className="info-value">{p.address || '-'}</span></div>
            </div>
            <div className="info-section">
              <h3>Medical Info</h3>
              <div className="info-row"><span className="info-label">Allergies</span><span className="info-value">{p.allergies || 'None'}</span></div>
              <div className="info-row"><span className="info-label">Conditions</span><span className="info-value">{p.medical_conditions || 'None'}</span></div>
            </div>
            <div className="info-section">
              <h3>Emergency Contact</h3>
              <div className="info-row"><span className="info-label">Name</span><span className="info-value">{p.emergency_contact_name || '-'}</span></div>
              <div className="info-row"><span className="info-label">Phone</span><span className="info-value">{p.emergency_contact_phone || '-'}</span></div>
            </div>
            <div className="info-section">
              <h3>Summary</h3>
              <div className="info-row"><span className="info-label">Active Meds</span><span className="info-value">{summary.active_medications_count}</span></div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="tabs">
            <div className={`tab ${activeTab === 'consultations' ? 'active' : ''}`} onClick={() => setActiveTab('consultations')}>Consultations ({summary.recent_consultations.length})</div>
            <div className={`tab ${activeTab === 'prescriptions' ? 'active' : ''}`} onClick={() => setActiveTab('prescriptions')}>Prescriptions ({summary.active_prescriptions.length})</div>
          </div>
          {activeTab === 'consultations' && (
            summary.recent_consultations.length === 0 ? <div className="empty-state">No consultations</div> : (
              <table>
                <thead><tr><th>#</th><th>Visit Type</th><th>Complaint</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {summary.recent_consultations.map(c => (
                    <tr key={c.id} className="clickable-row" onClick={() => navigate(`/consultations/${c.id}`)}>
                      <td>{c.consultation_number}</td>
                      <td>{c.visit_type.replace('_', ' ')}</td>
                      <td>{c.chief_complaint?.substring(0, 30)}...</td>
                      <td>{getStatusPill(c.status)}</td>
                      <td>{c.scheduled_at ? new Date(c.scheduled_at).toLocaleDateString() : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
          {activeTab === 'prescriptions' && (
            summary.active_prescriptions.length === 0 ? <div className="empty-state">No prescriptions</div> : (
              <table>
                <thead><tr><th>Rx #</th><th>Medication</th><th>Dosage</th><th>Status</th></tr></thead>
                <tbody>
                  {summary.active_prescriptions.map(pr => (
                    <tr key={pr.id} className="clickable-row" onClick={() => navigate(`/prescriptions?patient_id=${id}`)}>
                      <td>{pr.prescription_number}</td>
                      <td>{pr.medication_name}</td>
                      <td>{pr.dosage}</td>
                      <td>{getStatusPill(pr.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label>First Name</label><input value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
              <div className="form-group"><label>Last Name</label><input value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
              <div className="form-group"><label>Phone</label><input value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
              <div className="form-group"><label>Email</label><input value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
              <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as PatientUpdate['status'] })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Address</label><textarea value={editForm.address || ''} onChange={e => setEditForm({ ...editForm, address: e.target.value })} /></div>
              <div className="form-group"><label>Allergies</label><textarea value={editForm.allergies || ''} onChange={e => setEditForm({ ...editForm, allergies: e.target.value })} /></div>
              <div className="form-group"><label>Medical Conditions</label><textarea value={editForm.medical_conditions || ''} onChange={e => setEditForm({ ...editForm, medical_conditions: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdatePatient}>Update</button></div>
          </div>
        </div>
      )}
      {showConsultModal && (
        <div className="modal-overlay" onClick={() => setShowConsultModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Consultation</h2><button className="icon-btn" onClick={() => setShowConsultModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Visit Type</label><select value={consultForm.visit_type} onChange={e => setConsultForm({ ...consultForm, visit_type: e.target.value as typeof consultForm.visit_type })}>{VISIT_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="required">Chief Complaint</label><textarea value={consultForm.chief_complaint} onChange={e => setConsultForm({ ...consultForm, chief_complaint: e.target.value })} /></div>
              <div className="form-group"><label>Scheduled At</label><input type="datetime-local" value={consultForm.scheduled_at || ''} onChange={e => setConsultForm({ ...consultForm, scheduled_at: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowConsultModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateConsult}>Create</button></div>
          </div>
        </div>
      )}
      {showPrescModal && (
        <div className="modal-overlay" onClick={() => setShowPrescModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Prescription</h2><button className="icon-btn" onClick={() => setShowPrescModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Medication</label><select value={prescForm.medication_id} onChange={e => setPrescForm({ ...prescForm, medication_id: e.target.value })}><option value="">Select...</option>{medications.filter(m => m.is_active).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="required">Dosage</label><input value={prescForm.dosage} onChange={e => setPrescForm({ ...prescForm, dosage: e.target.value })} /></div>
              <div className="form-group"><label className="required">Frequency</label><input value={prescForm.frequency} onChange={e => setPrescForm({ ...prescForm, frequency: e.target.value })} /></div>
              <div className="form-group"><label className="required">Quantity</label><input type="number" min="1" value={prescForm.quantity} onChange={e => setPrescForm({ ...prescForm, quantity: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Refills</label><input type="number" min="0" max="12" value={prescForm.refills || 0} onChange={e => setPrescForm({ ...prescForm, refills: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Instructions</label><textarea value={prescForm.instructions || ''} onChange={e => setPrescForm({ ...prescForm, instructions: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPrescModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreatePresc}>Create</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}