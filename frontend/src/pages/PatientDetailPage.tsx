import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, update_triage, list_beds, assign_bed, release_bed, list_medications, create_medication_order } from '../api-client';
import type { PatientResponse, PatientUpdate, TriageUpdate, BedResponse, MedicationOrderResponse, MedicationOrderCreate, PatientStatus, MedicationRoute } from '../types';
import { PATIENT_STATUS_OPTIONS, MEDICATION_ROUTE_OPTIONS, BED_STATUS_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [availableBeds, setAvailableBeds] = useState<BedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showTriage, setShowTriage] = useState(false);
  const [showAssignBed, setShowAssignBed] = useState(false);
  const [showAddMed, setShowAddMed] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [triageForm, setTriageForm] = useState<TriageUpdate>({ triage_level: 3 });
  const [selectedBed, setSelectedBed] = useState('');
  const [medForm, setMedForm] = useState<MedicationOrderCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadPatient = async () => {
    if (!id) return;
    try {
      const p = await get_patient(id);
      setPatient(p);
      const meds = await list_medications({ patient_id: id });
      setMedications(meds.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadBeds = async () => {
    try {
      const beds = await list_beds({ status: 'available' });
      setAvailableBeds(beds.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadPatient();
    loadBeds();
  }, [id]);
  const handleEdit = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      await update_patient(patient.id, editForm);
      showToast('Patient updated', 'success');
      setShowEdit(false);
      loadPatient();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleTriage = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      await update_triage(patient.id, triageForm);
      showToast('Triage updated', 'success');
      setShowTriage(false);
      loadPatient();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleAssignBed = async () => {
    if (!patient || !selectedBed) return;
    setSubmitting(true);
    try {
      await assign_bed(selectedBed, { patient_id: patient.id });
      showToast('Bed assigned', 'success');
      setShowAssignBed(false);
      loadPatient();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleReleaseBed = async () => {
    if (!patient?.bed_id) return;
    if (!window.confirm('Release this bed?')) return;
    try {
      await release_bed(patient.bed_id);
      showToast('Bed released', 'success');
      loadPatient();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAddMed = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      await create_medication_order({ ...medForm, patient_id: patient.id });
      showToast('Medication order created', 'success');
      setShowAddMed(false);
      setMedForm({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', ordered_by: '', notes: '' });
      loadPatient();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = () => {
    if (!patient) return;
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      phone: patient.phone,
      chief_complaint: patient.chief_complaint,
      allergies: patient.allergies,
      status: patient.status,
      vital_heart_rate: patient.vital_heart_rate,
      vital_blood_pressure: patient.vital_blood_pressure,
      vital_temperature: patient.vital_temperature,
      vital_oxygen_saturation: patient.vital_oxygen_saturation,
    });
    setShowEdit(true);
  };
  const openTriage = () => {
    if (!patient) return;
    setTriageForm({ triage_level: patient.triage_level, triage_notes: patient.triage_notes || '' });
    setShowTriage(true);
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!patient) return <div className="empty-state">Patient not found</div>;
  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">
          <div>
            <h2 style={{ margin: 0 }}>{patient.first_name} {patient.last_name}</h2>
            <span style={{ color: 'var(--text-muted)' }}>MRN: {patient.mrn}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={openEdit}>Edit Patient</button>
            <button className="btn btn-secondary" onClick={openTriage}>Update Triage</button>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{patient.date_of_birth}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Gender</div>
              <div className="detail-value">{patient.gender}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{patient.phone || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill pill-${patient.status}`}>{patient.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Triage Level</div>
              <div className="detail-value"><span className={`pill pill-triage-${patient.triage_level}`}>ESI {patient.triage_level}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Arrival Time</div>
              <div className="detail-value">{new Date(patient.arrival_time).toLocaleString()}</div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-title">Chief Complaint</div>
          <p>{patient.chief_complaint}</p>
        </div>
        {patient.allergies && (
          <div className="detail-section">
            <div className="detail-title">Allergies</div>
            <p style={{ color: 'var(--danger)' }}>{patient.allergies}</p>
          </div>
        )}
        {patient.triage_notes && (
          <div className="detail-section">
            <div className="detail-title">Triage Notes</div>
            <p>{patient.triage_notes}</p>
          </div>
        )}
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">
          <h3 className="card-title">Vitals</h3>
        </div>
        <div className="vitals-grid">
          <div className="vital-card">
            <div className="vital-value">{patient.vital_heart_rate || '—'}</div>
            <div className="vital-label">Heart Rate (bpm)</div>
          </div>
          <div className="vital-card">
            <div className="vital-value">{patient.vital_blood_pressure || '—'}</div>
            <div className="vital-label">Blood Pressure</div>
          </div>
          <div className="vital-card">
            <div className="vital-value">{patient.vital_temperature || '—'}</div>
            <div className="vital-label">Temperature (°C)</div>
          </div>
          <div className="vital-card">
            <div className="vital-value">{patient.vital_oxygen_saturation || '—'}</div>
            <div className="vital-label">O2 Sat (%)</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="card-header">
          <h3 className="card-title">Bed Assignment</h3>
          {patient.bed_id ? (
            <button className="btn btn-danger btn-sm" onClick={handleReleaseBed}>Release Bed</button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => setShowAssignBed(true)}>Assign Bed</button>
          )}
        </div>
        {patient.bed_id ? (
          <p>Assigned to <strong>{patient.bed_number}</strong></p>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>No bed assigned</p>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Medications</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddMed(true)}>+ Add Medication</button>
        </div>
        {medications.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No medication orders</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Medication</th>
                  <th>Dosage</th>
                  <th>Route</th>
                  <th>Frequency</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {medications.map(m => (
                  <tr key={m.id}>
                    <td>{m.order_number}</td>
                    <td>{m.medication_name}</td>
                    <td>{m.dosage}</td>
                    <td>{m.route}</td>
                    <td>{m.frequency}</td>
                    <td><span className={`pill pill-${m.status}`}>{m.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea className="form-input" rows={2} value={editForm.chief_complaint || ''} onChange={e => setEditForm(f => ({ ...f, chief_complaint: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-input" rows={2} value={editForm.allergies || ''} onChange={e => setEditForm(f => ({ ...f, allergies: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PatientStatus }))}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Heart Rate</label>
                  <input type="number" className="form-input" value={editForm.vital_heart_rate || ''} onChange={e => setEditForm(f => ({ ...f, vital_heart_rate: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Blood Pressure</label>
                  <input className="form-input" value={editForm.vital_blood_pressure || ''} onChange={e => setEditForm(f => ({ ...f, vital_blood_pressure: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Temperature</label>
                  <input type="number" step="0.1" className="form-input" value={editForm.vital_temperature || ''} onChange={e => setEditForm(f => ({ ...f, vital_temperature: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">O2 Saturation</label>
                  <input type="number" className="form-input" value={editForm.vital_oxygen_saturation || ''} onChange={e => setEditForm(f => ({ ...f, vital_oxygen_saturation: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showTriage && (
        <div className="modal-overlay" onClick={() => setShowTriage(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Triage</h2>
              <button className="modal-close" onClick={() => setShowTriage(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Triage Level</label>
                <select className="form-input" value={triageForm.triage_level} onChange={e => setTriageForm(f => ({ ...f, triage_level: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>ESI {l}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={3} value={triageForm.triage_notes || ''} onChange={e => setTriageForm(f => ({ ...f, triage_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriage(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTriage} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignBed && (
        <div className="modal-overlay" onClick={() => setShowAssignBed(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Bed</h2>
              <button className="modal-close" onClick={() => setShowAssignBed(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Bed</label>
                <select className="form-input" value={selectedBed} onChange={e => setSelectedBed(e.target.value)}>
                  <option value="">Select...</option>
                  {availableBeds.map(b => <option key={b.id} value={b.id}>{b.bed_number} ({b.zone})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignBed(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssignBed} disabled={submitting || !selectedBed}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {showAddMed && (
        <div className="modal-overlay" onClick={() => setShowAddMed(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Medication Order</h2>
              <button className="modal-close" onClick={() => setShowAddMed(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Medication Name</label>
                <input className="form-input" value={medForm.medication_name} onChange={e => setMedForm(f => ({ ...f, medication_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Dosage</label>
                  <input className="form-input" value={medForm.dosage} onChange={e => setMedForm(f => ({ ...f, dosage: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Route</label>
                  <select className="form-input" value={medForm.route} onChange={e => setMedForm(f => ({ ...f, route: e.target.value as MedicationRoute }))}>
                    {MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Frequency</label>
                <input className="form-input" value={medForm.frequency} onChange={e => setMedForm(f => ({ ...f, frequency: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Ordered By</label>
                <input className="form-input" value={medForm.ordered_by || ''} onChange={e => setMedForm(f => ({ ...f, ordered_by: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={medForm.notes || ''} onChange={e => setMedForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddMed(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMed} disabled={submitting}>{submitting ? 'Creating...' : 'Create Order'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}