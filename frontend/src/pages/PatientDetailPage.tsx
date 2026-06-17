import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, list_medications, create_medication_order, list_beds, assign_bed } from '../api-client';
import type { PatientResponse, PatientUpdate, MedicationOrderResponse, MedicationOrderCreate, BedResponse } from '../types';
import { PATIENT_STATUS_OPTIONS, ROUTE_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [availableBeds, setAvailableBeds] = useState<BedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMedModal, setShowMedModal] = useState(false);
  const [showBedModal, setShowBedModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [medForm, setMedForm] = useState<MedicationOrderCreate>({
    patient_id: id ?? '',
    medication_name: '',
    dosage: '',
    route: 'oral',
    frequency: '',
  });
  const [selectedBedId, setSelectedBedId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, m] = await Promise.all([
        get_patient(id),
        list_medications({ patient_id: id }),
      ]);
      setPatient(p);
      setMedications(m.items);
      setEditForm({
        chief_complaint: p.chief_complaint,
        allergies: p.allergies,
        status: p.status,
        emergency_contact_name: p.emergency_contact_name,
        emergency_contact_phone: p.emergency_contact_phone,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadBeds = async () => {
    try {
      const b = await list_beds({ status: 'available' });
      setAvailableBeds(b.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = async () => {
    if (!patient) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(patient.id, editForm);
      setPatient(updated);
      setToast('Patient updated');
      setShowEditModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAddMed = async () => {
    setSubmitting(true);
    try {
      await create_medication_order(medForm);
      setToast('Medication order created');
      setShowMedModal(false);
      setMedForm({ patient_id: id ?? '', medication_name: '', dosage: '', route: 'oral', frequency: '' });
      const m = await list_medications({ patient_id: id });
      setMedications(m.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAssignBed = async () => {
    if (!selectedBedId || !patient) return;
    setSubmitting(true);
    try {
      await assign_bed(selectedBedId, { patient_id: patient.id });
      setToast('Bed assigned');
      setShowBedModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openBedModal = () => {
    loadBeds();
    setShowBedModal(true);
  };
  if (loading) return <div className="loading">Loading patient details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return <div className="empty-state">Patient not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          {patient.triage_level && (
            <span className={`triage-badge triage-${patient.triage_level}`}>{patient.triage_level}</span>
          )}
          <span className={`pill pill-${patient.status}`}>{patient.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit Patient</button>
          <button className="btn btn-primary" onClick={openBedModal}>Assign Bed</button>
          <button className="btn btn-success" onClick={() => setShowMedModal(true)}>Add Medication</button>
        </div>
      </div>
      <div className="card detail-section">
        <h3 className="detail-title">Patient Information</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">MRN</span>
            <span className="detail-value">{patient.mrn}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Date of Birth</span>
            <span className="detail-value">{patient.date_of_birth}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Gender</span>
            <span className="detail-value">{patient.gender ?? '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Arrival Time</span>
            <span className="detail-value">{new Date(patient.arrival_time).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Assigned Bed</span>
            <span className="detail-value">{patient.assigned_bed_number ?? 'None'}</span>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <h3 className="detail-title">Clinical Information</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Chief Complaint</span>
            <span className="detail-value">{patient.chief_complaint}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Allergies</span>
            <span className="detail-value">{patient.allergies ?? 'None reported'}</span>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <h3 className="detail-title">Emergency Contact</h3>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Name</span>
            <span className="detail-value">{patient.emergency_contact_name ?? '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{patient.emergency_contact_phone ?? '—'}</span>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <h3 className="detail-title">Medications</h3>
        {medications.length === 0 ? (
          <div className="empty-state">No medication orders</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Medication</th>
                <th>Dosage</th>
                <th>Route</th>
                <th>Frequency</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {medications.map((m) => (
                <tr key={m.id}>
                  <td>{m.medication_name}</td>
                  <td>{m.dosage}</td>
                  <td>{m.route.toUpperCase()}</td>
                  <td>{m.frequency}</td>
                  <td><span className={`pill pill-${m.status}`}>{m.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea
                  className="form-textarea"
                  value={editForm.chief_complaint ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, chief_complaint: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea
                  className="form-textarea"
                  value={editForm.allergies ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, allergies: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: (e.target.value || undefined) as PatientUpdate['status'] }))}
                >
                  {PATIENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showMedModal && (
        <div className="modal-overlay" onClick={() => setShowMedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Medication Order</h2>
              <button className="modal-close" onClick={() => setShowMedModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Medication Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={medForm.medication_name}
                  onChange={(e) => setMedForm((f) => ({ ...f, medication_name: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Dosage</label>
                  <input
                    type="text"
                    className="form-input"
                    value={medForm.dosage}
                    onChange={(e) => setMedForm((f) => ({ ...f, dosage: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Route</label>
                  <select
                    className="form-select"
                    value={medForm.route}
                    onChange={(e) => setMedForm((f) => ({ ...f, route: e.target.value as MedicationOrderCreate['route'] }))}
                  >
                    {ROUTE_OPTIONS.map((r) => (
                      <option key={r} value={r}>{r.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Frequency</label>
                <input
                  type="text"
                  className="form-input"
                  value={medForm.frequency}
                  onChange={(e) => setMedForm((f) => ({ ...f, frequency: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instructions</label>
                <textarea
                  className="form-textarea"
                  value={medForm.instructions ?? ''}
                  onChange={(e) => setMedForm((f) => ({ ...f, instructions: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ordered By</label>
                <input
                  type="text"
                  className="form-input"
                  value={medForm.ordered_by ?? ''}
                  onChange={(e) => setMedForm((f) => ({ ...f, ordered_by: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddMed} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showBedModal && (
        <div className="modal-overlay" onClick={() => setShowBedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Bed</h2>
              <button className="modal-close" onClick={() => setShowBedModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {availableBeds.length === 0 ? (
                <div className="empty-state">No available beds</div>
              ) : (
                <div className="form-group">
                  <label className="form-label required">Select Bed</label>
                  <select
                    className="form-select"
                    value={selectedBedId}
                    onChange={(e) => setSelectedBedId(e.target.value)}
                  >
                    <option value="">Choose a bed...</option>
                    {availableBeds.map((b) => (
                      <option key={b.id} value={b.id}>{b.bed_number} ({b.zone})</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssignBed} disabled={submitting || !selectedBedId}>
                {submitting ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}