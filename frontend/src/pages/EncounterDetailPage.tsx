import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_encounter, update_encounter, list_encounter_vital_signs, create_vital_signs } from '../api-client';
import type { EncounterResponse, EncounterUpdate, VitalSignsResponse, VitalSignsCreate } from '../types';
import { ENCOUNTER_STATUS_OPTIONS, ENCOUNTER_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EncounterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [encounter, setEncounter] = useState<EncounterResponse | null>(null);
  const [vitals, setVitals] = useState<VitalSignsResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [editForm, setEditForm] = useState<EncounterUpdate>({});
  const [vitalsForm, setVitalsForm] = useState<VitalSignsCreate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [e, v] = await Promise.all([get_encounter(id), list_encounter_vital_signs(id)]);
      setEncounter(e);
      setVitals(v.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!encounter) return;
    setEditForm({ encounter_type: encounter.encounter_type, chief_complaint: encounter.chief_complaint, attending_physician: encounter.attending_physician, department: encounter.department, status: encounter.status, clinical_notes: encounter.clinical_notes });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_encounter(id, editForm);
      setToast('Encounter updated');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openAddVitals = () => {
    setVitalsForm({});
    setShowVitalsModal(true);
  };
  const handleCreateVitals = async () => {
    if (!id) return;
    try {
      await create_vital_signs(id, vitalsForm);
      setToast('Vitals recorded');
      setShowVitalsModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const classes: Record<string, string> = { SCHEDULED: 'pill pill-blue', IN_PROGRESS: 'pill pill-yellow', COMPLETED: 'pill pill-green', CANCELLED: 'pill pill-red' };
    return <span className={classes[status] || 'pill pill-gray'}>{status}</span>;
  };
  const vitalsColumns: Column<VitalSignsResponse>[] = [
    { key: 'recorded_at', header: 'Recorded At', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'blood_pressure_systolic', header: 'BP', render: (_, row) => row.blood_pressure_systolic && row.blood_pressure_diastolic ? `${row.blood_pressure_systolic}/${row.blood_pressure_diastolic}` : '-' },
    { key: 'heart_rate', header: 'HR', render: (v) => v ? `${v} bpm` : '-' },
    { key: 'respiratory_rate', header: 'RR', render: (v) => v ? `${v}/min` : '-' },
    { key: 'temperature', header: 'Temp', render: (v) => v ? `${v}°F` : '-' },
    { key: 'oxygen_saturation', header: 'O2 Sat', render: (v) => v ? `${v}%` : '-' },
    { key: 'pain_score', header: 'Pain', render: (v) => v !== null ? `${v}/10` : '-' },
    { key: 'notes', header: 'Notes', render: (v) => String(v || '-') },
  ];
  if (loading) return <div className="loading">Loading encounter...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!encounter) return <div className="error">Encounter not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/encounters')}>← Back to Encounters</button>
      <div className="page-header">
        <h1 className="page-title">Encounter Details</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit Encounter</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Patient Information</h3>
          <div className="detail-row"><span className="detail-label">Patient</span><span className="detail-value"><button className="back-btn" style={{ margin: 0, display: 'inline' }} onClick={() => navigate(`/patients/${encounter.patient_id}`)}>{encounter.patient_name}</button></span></div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{encounter.patient_mrn}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Encounter Details</h3>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{encounter.encounter_type}</span></div>
          <div className="detail-row"><span className="detail-label">Date</span><span className="detail-value">{new Date(encounter.encounter_date).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(encounter.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Chief Complaint</span><span className="detail-value">{encounter.chief_complaint}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Clinical Information</h3>
          <div className="detail-row"><span className="detail-label">Physician</span><span className="detail-value">{encounter.attending_physician || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Department</span><span className="detail-value">{encounter.department || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Discharge Date</span><span className="detail-value">{encounter.discharge_date ? new Date(encounter.discharge_date).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{encounter.clinical_notes || '-'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Vital Signs</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddVitals}>+ Record Vitals</button>
        </div>
        <DataTable data={vitals} columns={vitalsColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Encounter</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={editForm.encounter_type || ''} onChange={(e) => setEditForm({ ...editForm, encounter_type: e.target.value as EncounterUpdate['encounter_type'] })}>
                    {ENCOUNTER_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as EncounterUpdate['status'] })}>
                    {ENCOUNTER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Chief Complaint</label>
                <textarea className="form-textarea" value={editForm.chief_complaint || ''} onChange={(e) => setEditForm({ ...editForm, chief_complaint: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Attending Physician</label>
                  <input type="text" className="form-input" value={editForm.attending_physician || ''} onChange={(e) => setEditForm({ ...editForm, attending_physician: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input type="text" className="form-input" value={editForm.department || ''} onChange={(e) => setEditForm({ ...editForm, department: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Clinical Notes</label>
                <textarea className="form-textarea" value={editForm.clinical_notes || ''} onChange={(e) => setEditForm({ ...editForm, clinical_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showVitalsModal && (
        <div className="modal-overlay" onClick={() => setShowVitalsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Vital Signs</h3>
              <button className="modal-close" onClick={() => setShowVitalsModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Systolic BP</label>
                  <input type="number" className="form-input" value={vitalsForm.blood_pressure_systolic || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Diastolic BP</label>
                  <input type="number" className="form-input" value={vitalsForm.blood_pressure_diastolic || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Heart Rate (bpm)</label>
                  <input type="number" className="form-input" value={vitalsForm.heart_rate || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, heart_rate: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Respiratory Rate</label>
                  <input type="number" className="form-input" value={vitalsForm.respiratory_rate || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, respiratory_rate: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Temperature (°F)</label>
                  <input type="number" step="0.1" className="form-input" value={vitalsForm.temperature || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, temperature: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">O2 Saturation (%)</label>
                  <input type="number" className="form-input" value={vitalsForm.oxygen_saturation || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input type="number" step="0.1" className="form-input" value={vitalsForm.weight_kg || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, weight_kg: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Height (cm)</label>
                  <input type="number" step="0.1" className="form-input" value={vitalsForm.height_cm || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, height_cm: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Pain Score (0-10)</label>
                <input type="number" min="0" max="10" className="form-input" value={vitalsForm.pain_score !== null && vitalsForm.pain_score !== undefined ? vitalsForm.pain_score : ''} onChange={(e) => setVitalsForm({ ...vitalsForm, pain_score: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={vitalsForm.notes || ''} onChange={(e) => setVitalsForm({ ...vitalsForm, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVitalsModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateVitals}>Record</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}