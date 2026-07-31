import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_encounter, update_encounter, list_encounter_prescriptions, create_prescription, update_prescription, delete_prescription } from '../api-client';
import type { EncounterResponse, EncounterUpdate, PrescriptionResponse, PrescriptionCreate, PrescriptionUpdate, EncounterStatus, Route } from '../types';
import { ENCOUNTER_STATUS_OPTIONS, ROUTE_OPTIONS } from '../types';

export default function EncounterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [encounter, setEncounter] = useState<EncounterResponse | null>(null);
  const [prescriptions, setPrescriptions] = useState<PrescriptionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [prescriptionModalOpen, setPrescriptionModalOpen] = useState(false);
  const [editPrescription, setEditPrescription] = useState<PrescriptionResponse | null>(null);
  const [viewPrescription, setViewPrescription] = useState<PrescriptionResponse | null>(null);
  const [form, setForm] = useState<EncounterUpdate>({});
  const [prescriptionForm, setPrescriptionForm] = useState<PrescriptionCreate>({ patient_id: '', encounter_id: '', medication_name: '', dosage: '', frequency: '', duration_days: 1, quantity: 1 });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [e, p] = await Promise.all([get_encounter(id), list_encounter_prescriptions(id)]);
        setEncounter(e);
        setPrescriptions(p.items);
      } catch (err) {
        setError((err as Error).message);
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

  const handleStatusChange = async (newStatus: EncounterStatus) => {
    if (!id) return;
    try {
      const updated = await update_encounter(id, { status: newStatus });
      setEncounter(updated);
      setToast('Status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEdit = () => {
    if (!encounter) return;
    setForm({
      encounter_date: encounter.encounter_date.slice(0, 16),
      chief_complaint: encounter.chief_complaint,
      vitals_blood_pressure: encounter.vitals_blood_pressure,
      vitals_temperature: encounter.vitals_temperature,
      vitals_pulse: encounter.vitals_pulse,
      vitals_weight: encounter.vitals_weight,
      vitals_height: encounter.vitals_height,
      vitals_o2_saturation: encounter.vitals_o2_saturation,
      soap_subjective: encounter.soap_subjective,
      soap_objective: encounter.soap_objective,
      soap_assessment: encounter.soap_assessment,
      soap_plan: encounter.soap_plan,
      icd10_codes: encounter.icd10_codes,
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_encounter(id, form);
      setEncounter(updated);
      setEditModalOpen(false);
      setToast('Encounter updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openPrescriptionModal = (rx?: PrescriptionResponse) => {
    if (!encounter) return;
    if (rx) {
      setEditPrescription(rx);
      setPrescriptionForm({
        patient_id: rx.patient_id,
        encounter_id: rx.encounter_id,
        medication_name: rx.medication_name,
        dosage: rx.dosage,
        frequency: rx.frequency,
        route: rx.route,
        duration_days: rx.duration_days,
        quantity: rx.quantity,
        refills: rx.refills,
        instructions: rx.instructions,
      });
    } else {
      setEditPrescription(null);
      setPrescriptionForm({
        patient_id: encounter.patient_id,
        encounter_id: encounter.id,
        medication_name: '',
        dosage: '',
        frequency: '',
        route: 'Oral',
        duration_days: 1,
        quantity: 1,
        refills: 0,
        instructions: null,
      });
    }
    setPrescriptionModalOpen(true);
  };

  const handlePrescriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editPrescription) {
        const updateData: PrescriptionUpdate = {
          medication_name: prescriptionForm.medication_name,
          dosage: prescriptionForm.dosage,
          frequency: prescriptionForm.frequency,
          route: prescriptionForm.route,
          duration_days: prescriptionForm.duration_days,
          quantity: prescriptionForm.quantity,
          refills: prescriptionForm.refills,
          instructions: prescriptionForm.instructions,
        };
        await update_prescription(editPrescription.id, updateData);
        setToast('Prescription updated');
      } else {
        await create_prescription(prescriptionForm);
        setToast('Prescription created');
      }
      const p = await list_encounter_prescriptions(id!);
      setPrescriptions(p.items);
      setPrescriptionModalOpen(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePrescription = async (rxId: string) => {
    if (!window.confirm('Delete this prescription?')) return;
    try {
      await delete_prescription(rxId);
      const p = await list_encounter_prescriptions(id!);
      setPrescriptions(p.items);
      setToast('Prescription deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  if (loading) return <div className="card"><div className="skeleton" style={{ height: '200px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!encounter) return <div className="card">Encounter not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/encounters')}>← Back to Encounters</button>
      <div className="page-header">
        <h1 className="page-title">Encounter Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select className="filter-select" value={encounter.status} onChange={e => handleStatusChange(e.target.value as EncounterStatus)}>
            {ENCOUNTER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={() => openPrescriptionModal()}>+ Add Prescription</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Patient Information</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{encounter.patient_name}</span></div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{encounter.patient_mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Encounter Date</span><span className="detail-value">{new Date(encounter.encounter_date).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className={`pill pill-${encounter.status.toLowerCase().replace(' ', '-')}`}>{encounter.status}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Vitals</div>
          <div className="detail-row"><span className="detail-label">Blood Pressure</span><span className="detail-value">{encounter.vitals_blood_pressure || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Temperature</span><span className="detail-value">{encounter.vitals_temperature ? `${encounter.vitals_temperature}°F` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Pulse</span><span className="detail-value">{encounter.vitals_pulse ?? '-'}</span></div>
          <div className="detail-row"><span className="detail-label">O2 Saturation</span><span className="detail-value">{encounter.vitals_o2_saturation ? `${encounter.vitals_o2_saturation}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Weight</span><span className="detail-value">{encounter.vitals_weight ? `${encounter.vitals_weight} lbs` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Height</span><span className="detail-value">{encounter.vitals_height ? `${encounter.vitals_height} in` : '-'}</span></div>
        </div>
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <div className="detail-section-title">Clinical Notes</div>
          <div className="detail-row"><span className="detail-label">Chief Complaint</span><span className="detail-value">{encounter.chief_complaint}</span></div>
          <div className="detail-row"><span className="detail-label">Subjective</span><span className="detail-value">{encounter.soap_subjective || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Objective</span><span className="detail-value">{encounter.soap_objective || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Assessment</span><span className="detail-value">{encounter.soap_assessment || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Plan</span><span className="detail-value">{encounter.soap_plan || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">ICD-10 Codes</span><span className="detail-value">{encounter.icd10_codes || '-'}</span></div>
        </div>
      </div>
      <div className="list-section">
        <h2 style={{ marginBottom: '1rem' }}>Prescriptions</h2>
        {prescriptions.length === 0 ? (
          <div className="empty-state">No prescriptions found</div>
        ) : (
          prescriptions.map(rx => (
            <div key={rx.id} className="list-item">
              <div style={{ flex: 1 }} onClick={() => setViewPrescription(rx)}>
                <div style={{ fontWeight: 500 }}>{rx.medication_name} - {rx.dosage}</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{rx.frequency} | {rx.duration_days} days | Qty: {rx.quantity}</div>
              </div>
              <div className="actions-cell">
                <span className={`pill pill-${rx.status.toLowerCase().replace(' ', '-')}`}>{rx.status}</span>
                <button className="btn btn-icon" onClick={() => setViewPrescription(rx)} title="View">👁</button>
                <button className="btn btn-icon" onClick={() => openPrescriptionModal(rx)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDeletePrescription(rx.id)} title="Delete">🗑️</button>
              </div>
            </div>
          ))
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Encounter</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Encounter Date</label>
                  <input type="datetime-local" className="form-input" value={form.encounter_date || ''} onChange={e => setForm({ ...form, encounter_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Complaint</label>
                  <textarea className="form-textarea" value={form.chief_complaint || ''} onChange={e => setForm({ ...form, chief_complaint: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Blood Pressure</label>
                    <input className="form-input" value={form.vitals_blood_pressure || ''} onChange={e => setForm({ ...form, vitals_blood_pressure: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Temperature</label>
                    <input type="number" step="0.1" className="form-input" value={form.vitals_temperature ?? ''} onChange={e => setForm({ ...form, vitals_temperature: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Subjective</label>
                  <textarea className="form-textarea" value={form.soap_subjective || ''} onChange={e => setForm({ ...form, soap_subjective: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Objective</label>
                  <textarea className="form-textarea" value={form.soap_objective || ''} onChange={e => setForm({ ...form, soap_objective: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assessment</label>
                  <textarea className="form-textarea" value={form.soap_assessment || ''} onChange={e => setForm({ ...form, soap_assessment: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan</label>
                  <textarea className="form-textarea" value={form.soap_plan || ''} onChange={e => setForm({ ...form, soap_plan: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {prescriptionModalOpen && (
        <div className="modal-overlay" onClick={() => setPrescriptionModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editPrescription ? 'Edit Prescription' : 'Add Prescription'}</h2>
              <button className="modal-close" onClick={() => setPrescriptionModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handlePrescriptionSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Medication Name</label>
                  <input className="form-input" value={prescriptionForm.medication_name} onChange={e => setPrescriptionForm({ ...prescriptionForm, medication_name: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Dosage</label>
                    <input className="form-input" value={prescriptionForm.dosage} onChange={e => setPrescriptionForm({ ...prescriptionForm, dosage: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Frequency</label>
                    <input className="form-input" value={prescriptionForm.frequency} onChange={e => setPrescriptionForm({ ...prescriptionForm, frequency: e.target.value })} required placeholder="e.g. Once daily" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Route</label>
                    <select className="form-select" value={prescriptionForm.route} onChange={e => setPrescriptionForm({ ...prescriptionForm, route: e.target.value as Route })} required>
                      {ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Duration (days)</label>
                    <input type="number" min="1" className="form-input" value={prescriptionForm.duration_days} onChange={e => setPrescriptionForm({ ...prescriptionForm, duration_days: Number(e.target.value) })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Quantity</label>
                    <input type="number" min="1" className="form-input" value={prescriptionForm.quantity} onChange={e => setPrescriptionForm({ ...prescriptionForm, quantity: Number(e.target.value) })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Refills</label>
                    <input type="number" min="0" className="form-input" value={prescriptionForm.refills ?? 0} onChange={e => setPrescriptionForm({ ...prescriptionForm, refills: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructions</label>
                  <textarea className="form-textarea" value={prescriptionForm.instructions || ''} onChange={e => setPrescriptionForm({ ...prescriptionForm, instructions: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setPrescriptionModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {viewPrescription && (
        <div className="modal-overlay" onClick={() => setViewPrescription(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Prescription Details</h2>
              <button className="modal-close" onClick={() => setViewPrescription(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Rx Number</span><span className="detail-value">{viewPrescription.rx_number}</span></div>
              <div className="detail-row"><span className="detail-label">Medication</span><span className="detail-value">{viewPrescription.medication_name}</span></div>
              <div className="detail-row"><span className="detail-label">Dosage</span><span className="detail-value">{viewPrescription.dosage}</span></div>
              <div className="detail-row"><span className="detail-label">Frequency</span><span className="detail-value">{viewPrescription.frequency}</span></div>
              <div className="detail-row"><span className="detail-label">Route</span><span className="detail-value">{viewPrescription.route}</span></div>
              <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{viewPrescription.duration_days} days</span></div>
              <div className="detail-row"><span className="detail-label">Quantity</span><span className="detail-value">{viewPrescription.quantity}</span></div>
              <div className="detail-row"><span className="detail-label">Refills</span><span className="detail-value">{viewPrescription.refills}</span></div>
              <div className="detail-row"><span className="detail-label">Instructions</span><span className="detail-value">{viewPrescription.instructions || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill pill-${viewPrescription.status.toLowerCase()}`}>{viewPrescription.status}</span></div>
              <div className="detail-row"><span className="detail-label">Prescribed Date</span><span className="detail-value">{new Date(viewPrescription.prescribed_date).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}