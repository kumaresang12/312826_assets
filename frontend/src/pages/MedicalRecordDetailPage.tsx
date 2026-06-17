import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_medical_record, update_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordUpdate } from '../types';
export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<MedicalRecordUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_medical_record(id);
        setRecord(data);
        setError(null);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!record) return;
    setForm({ chief_complaint: record.chief_complaint, subjective_notes: record.subjective_notes, objective_notes: record.objective_notes, assessment: record.assessment, plan: record.plan, diagnosis_codes: record.diagnosis_codes, vitals_blood_pressure: record.vitals_blood_pressure, vitals_heart_rate: record.vitals_heart_rate, vitals_temperature: record.vitals_temperature, vitals_weight: record.vitals_weight, vitals_height: record.vitals_height });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_medical_record(id, form);
      setRecord(updated);
      setShowModal(false);
      setToast('Record updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getTypePill = (type: string) => {
    const colors: Record<string, string> = { office_visit: 'pill-blue', follow_up: 'pill-cyan', initial_evaluation: 'pill-purple', procedure: 'pill-orange', lab_result: 'pill-green', imaging: 'pill-indigo' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!record) return <div className="empty-state"><p>Record not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Record</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Encounter Info</h3>
          <div className="detail-row"><span className="detail-label">Date</span><span className="detail-value">{new Date(record.encounter_date).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{getTypePill(record.record_type)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Patient</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{record.patient_name}</span></div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{record.patient_mrn}</span></div>
        </div>
        <div className="detail-section">
          <h3>Provider</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">Dr. {record.provider_name}</span></div>
        </div>
        <div className="detail-section">
          <h3>Vitals</h3>
          <div className="detail-row"><span className="detail-label">Blood Pressure</span><span className="detail-value">{record.vitals_blood_pressure || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Heart Rate</span><span className="detail-value">{record.vitals_heart_rate ? `${record.vitals_heart_rate} bpm` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Temperature</span><span className="detail-value">{record.vitals_temperature ? `${record.vitals_temperature}°F` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Weight</span><span className="detail-value">{record.vitals_weight ? `${record.vitals_weight} lbs` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Height</span><span className="detail-value">{record.vitals_height ? `${record.vitals_height} in` : '-'}</span></div>
        </div>
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>SOAP Notes</h3>
          <div className="detail-row"><span className="detail-label">Chief Complaint</span><span className="detail-value">{record.chief_complaint}</span></div>
          <div className="detail-row"><span className="detail-label">Subjective</span><span className="detail-value">{record.subjective_notes || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Objective</span><span className="detail-value">{record.objective_notes || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Assessment</span><span className="detail-value">{record.assessment || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Plan</span><span className="detail-value">{record.plan || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Diagnosis Codes</span><span className="detail-value">{record.diagnosis_codes || '-'}</span></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Record</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Chief Complaint</label><input value={form.chief_complaint || ''} onChange={e => setForm({ ...form, chief_complaint: e.target.value })} /></div>
              <div className="form-group"><label>Subjective Notes</label><textarea value={form.subjective_notes || ''} onChange={e => setForm({ ...form, subjective_notes: e.target.value })} /></div>
              <div className="form-group"><label>Objective Notes</label><textarea value={form.objective_notes || ''} onChange={e => setForm({ ...form, objective_notes: e.target.value })} /></div>
              <div className="form-group"><label>Assessment</label><textarea value={form.assessment || ''} onChange={e => setForm({ ...form, assessment: e.target.value })} /></div>
              <div className="form-group"><label>Plan</label><textarea value={form.plan || ''} onChange={e => setForm({ ...form, plan: e.target.value })} /></div>
              <div className="form-group"><label>Diagnosis Codes</label><input value={form.diagnosis_codes || ''} onChange={e => setForm({ ...form, diagnosis_codes: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Blood Pressure</label><input value={form.vitals_blood_pressure || ''} onChange={e => setForm({ ...form, vitals_blood_pressure: e.target.value })} placeholder="120/80" /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={form.vitals_heart_rate || ''} onChange={e => setForm({ ...form, vitals_heart_rate: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={form.vitals_temperature || ''} onChange={e => setForm({ ...form, vitals_temperature: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label>Weight (lbs)</label><input type="number" step="0.1" value={form.vitals_weight || ''} onChange={e => setForm({ ...form, vitals_weight: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <div className="form-group"><label>Height (in)</label><input type="number" step="0.1" value={form.vitals_height || ''} onChange={e => setForm({ ...form, vitals_height: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}