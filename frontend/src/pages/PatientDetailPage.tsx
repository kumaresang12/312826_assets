import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_patient_medications, add_patient_medication, update_medication, delete_medication, submit_medication_review } from '../api-client';
import type { PatientResponse, PatientUpdateRequest, MedicationResponse, MedicationCreateRequest, MedicationUpdateRequest, MedicationReviewRequest } from '../types';
import { ROUTE_OPTIONS, REVIEW_ACTION_OPTIONS } from '../types';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddMedModal, setShowAddMedModal] = useState(false);
  const [showEditMedModal, setShowEditMedModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedMed, setSelectedMed] = useState<MedicationResponse | null>(null);
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({});
  const [medForm, setMedForm] = useState<MedicationCreateRequest>({ drug_name: '', dosage: '', frequency: '', route: 'ORAL', start_date: '' });
  const [editMedForm, setEditMedForm] = useState<MedicationUpdateRequest>({});
  const [reviewForm, setReviewForm] = useState<MedicationReviewRequest>({ action: 'APPROVE', justification: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [patientData, medsData] = await Promise.all([get_patient(id), list_patient_medications(id, false)]);
        setPatient(patientData);
        setMedications(medsData.items);
        setEditForm({
          first_name: patientData.first_name,
          last_name: patientData.last_name,
          phone: patientData.phone,
          email: patientData.email,
          allergies: patientData.allergies,
          active_conditions: patientData.active_conditions
        });
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleEditPatient = async () => {
    if (!patient) return;
    setSaving(true);
    try {
      const updated = await update_patient(patient.id, editForm);
      setPatient(updated);
      setShowEditModal(false);
      showToast('Patient updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddMedication = async () => {
    if (!patient || !medForm.drug_name || !medForm.dosage || !medForm.frequency || !medForm.start_date) {
      showToast('Please fill required fields', 'error');
      return;
    }
    setSaving(true);
    try {
      const newMed = await add_patient_medication(patient.id, medForm);
      setMedications(ms => [...ms, newMed]);
      setShowAddMedModal(false);
      setMedForm({ drug_name: '', dosage: '', frequency: '', route: 'ORAL', start_date: '' });
      showToast('Medication added', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEditMedication = async () => {
    if (!selectedMed) return;
    setSaving(true);
    try {
      const updated = await update_medication(selectedMed.id, editMedForm);
      setMedications(ms => ms.map(m => m.id === selectedMed.id ? updated : m));
      setShowEditMedModal(false);
      showToast('Medication updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscontinue = async (med: MedicationResponse) => {
    if (!window.confirm(`Discontinue ${med.drug_name}?`)) return;
    try {
      await delete_medication(med.id);
      setMedications(ms => ms.filter(m => m.id !== med.id));
      showToast('Medication discontinued', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleReview = async () => {
    if (!selectedMed || !reviewForm.justification) return;
    setSaving(true);
    try {
      const updated = await submit_medication_review(selectedMed.id, reviewForm);
      setMedications(ms => ms.map(m => m.id === selectedMed.id ? updated : m));
      setShowReviewModal(false);
      setReviewForm({ action: 'APPROVE', justification: '' });
      showToast('Review submitted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEditMed = (med: MedicationResponse) => {
    setSelectedMed(med);
    setEditMedForm({
      dosage: med.dosage,
      frequency: med.frequency,
      route: med.route,
      end_date: med.end_date,
      indication: med.indication,
      pharmacy_notes: med.pharmacy_notes
    });
    setShowEditMedModal(true);
  };

  const getReviewPillClass = (status: string) => {
    const map: Record<string, string> = { 'PENDING': 'pill-pending', 'APPROVED': 'pill-approved', 'FLAGGED': 'pill-flagged', 'ADJUSTED': 'pill-adjusted' };
    return map[status] || '';
  };

  if (loading) {
    return (
      <div>
        <a className="back-link" onClick={() => navigate('/patients')}>← Back to Patients</a>
        <div className="skeleton" style={{ height: '200px', marginBottom: '1rem' }} />
        <div className="skeleton" style={{ height: '150px' }} />
      </div>
    );
  }

  if (!patient) {
    return (
      <div>
        <a className="back-link" onClick={() => navigate('/patients')}>← Back to Patients</a>
        <div className="card"><div className="card-body">Patient not found</div></div>
      </div>
    );
  }

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/patients')}>← Back to Patients</a>
      <div className="page-header">
        <h1 className="page-title">{patient.full_name}</h1>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/worklist?patient_id=${patient.id}`)}>View Tasks</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">Patient Information</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">MRN</span>
              <span className="detail-value">{patient.mrn}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth</span>
              <span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Phone</span>
              <span className="detail-value">{patient.phone || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email</span>
              <span className="detail-value">{patient.email || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Active Medications</span>
              <span className="detail-value">{patient.active_medication_count}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Created</span>
              <span className="detail-value">{new Date(patient.created_at).toLocaleDateString()}</span>
            </div>
          </div>
          {patient.allergies && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fef2f2', borderRadius: 'var(--radius)', color: 'var(--danger)' }}>
              <strong>⚠️ Allergies:</strong> {patient.allergies}
            </div>
          )}
          {patient.active_conditions && (
            <div style={{ marginTop: '0.75rem' }}>
              <strong>Active Conditions:</strong> {patient.active_conditions}
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Medications</span>
          <button className="btn btn-sm btn-primary" onClick={() => setShowAddMedModal(true)}>+ Add Medication</button>
        </div>
        <div className="card-body">
          {medications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No medications</div>
              <p>Add a medication to get started</p>
            </div>
          ) : (
            <div className="med-list">
              {medications.map(med => (
                <div key={med.id} className="med-item">
                  <div className="med-info">
                    <span className="med-name">
                      {med.drug_name}
                      {med.has_interaction_alert && <span className="alert-icon"> ⚠️</span>}
                      {!med.is_active && <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>(Inactive)</span>}
                    </span>
                    <span className="med-details">
                      {med.dosage} • {med.frequency} • {med.route} • Started {new Date(med.start_date).toLocaleDateString()}
                    </span>
                    {med.indication && <span className="med-details">Indication: {med.indication}</span>}
                  </div>
                  <div className="med-actions">
                    <span className={`pill ${getReviewPillClass(med.review_status)}`}>{med.review_status}</span>
                    <button className="btn btn-sm btn-secondary" onClick={() => { setSelectedMed(med); setShowReviewModal(true); }}>Review</button>
                    <button className="btn btn-sm btn-secondary" onClick={() => openEditMed(med)}>Edit</button>
                    {med.is_active && <button className="btn btn-sm btn-danger" onClick={() => handleDiscontinue(med)}>Discontinue</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Patient</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={(e) => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" value={editForm.allergies || ''} onChange={(e) => setEditForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Active Conditions</label>
                <textarea className="form-input" value={editForm.active_conditions || ''} onChange={(e) => setEditForm(f => ({ ...f, active_conditions: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditPatient} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAddMedModal && (
        <div className="modal-overlay" onClick={() => setShowAddMedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Medication</span>
              <button className="modal-close" onClick={() => setShowAddMedModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Drug Name</label>
                <input className="form-input" value={medForm.drug_name} onChange={(e) => setMedForm(f => ({ ...f, drug_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Dosage</label>
                <input className="form-input" value={medForm.dosage} onChange={(e) => setMedForm(f => ({ ...f, dosage: e.target.value }))} placeholder="e.g., 500mg" />
              </div>
              <div className="form-group">
                <label className="form-label required">Frequency</label>
                <input className="form-input" value={medForm.frequency} onChange={(e) => setMedForm(f => ({ ...f, frequency: e.target.value }))} placeholder="e.g., twice daily" />
              </div>
              <div className="form-group">
                <label className="form-label required">Route</label>
                <select className="form-input" value={medForm.route} onChange={(e) => setMedForm(f => ({ ...f, route: e.target.value as MedicationCreateRequest['route'] }))}>
                  {ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input" value={medForm.start_date} onChange={(e) => setMedForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={medForm.end_date || ''} onChange={(e) => setMedForm(f => ({ ...f, end_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Indication</label>
                <input className="form-input" value={medForm.indication || ''} onChange={(e) => setMedForm(f => ({ ...f, indication: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Prescriber Name</label>
                <input className="form-input" value={medForm.prescriber_name || ''} onChange={(e) => setMedForm(f => ({ ...f, prescriber_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Pharmacy Notes</label>
                <textarea className="form-input" value={medForm.pharmacy_notes || ''} onChange={(e) => setMedForm(f => ({ ...f, pharmacy_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddMedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMedication} disabled={saving}>{saving ? 'Adding...' : 'Add Medication'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditMedModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowEditMedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit {selectedMed.drug_name}</span>
              <button className="modal-close" onClick={() => setShowEditMedModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Dosage</label>
                <input className="form-input" value={editMedForm.dosage || ''} onChange={(e) => setEditMedForm(f => ({ ...f, dosage: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Frequency</label>
                <input className="form-input" value={editMedForm.frequency || ''} onChange={(e) => setEditMedForm(f => ({ ...f, frequency: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Route</label>
                <select className="form-input" value={editMedForm.route || ''} onChange={(e) => setEditMedForm(f => ({ ...f, route: e.target.value as MedicationUpdateRequest['route'] }))}>
                  {ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={editMedForm.end_date || ''} onChange={(e) => setEditMedForm(f => ({ ...f, end_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Indication</label>
                <input className="form-input" value={editMedForm.indication || ''} onChange={(e) => setEditMedForm(f => ({ ...f, indication: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Pharmacy Notes</label>
                <textarea className="form-input" value={editMedForm.pharmacy_notes || ''} onChange={(e) => setEditMedForm(f => ({ ...f, pharmacy_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditMedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditMedication} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showReviewModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Review: {selectedMed.drug_name}</span>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Action</label>
                <select className="form-input" value={reviewForm.action} onChange={(e) => setReviewForm(f => ({ ...f, action: e.target.value as MedicationReviewRequest['action'] }))}>
                  {REVIEW_ACTION_OPTIONS.map(a => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Justification</label>
                <textarea className="form-input" value={reviewForm.justification} onChange={(e) => setReviewForm(f => ({ ...f, justification: e.target.value }))} />
              </div>
              {reviewForm.action === 'ADJUST_DOSE' && (
                <>
                  <div className="form-group">
                    <label className="form-label">New Dosage</label>
                    <input className="form-input" value={reviewForm.new_dosage || ''} onChange={(e) => setReviewForm(f => ({ ...f, new_dosage: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Frequency</label>
                    <input className="form-input" value={reviewForm.new_frequency || ''} onChange={(e) => setReviewForm(f => ({ ...f, new_frequency: e.target.value }))} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleReview} disabled={!reviewForm.justification || saving}>{saving ? 'Submitting...' : 'Submit Review'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}