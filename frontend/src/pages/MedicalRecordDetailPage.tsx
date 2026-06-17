import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_medical_record, update_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordUpdate } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MedicalRecordUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const r = await get_medical_record(id);
        setRecord(r);
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!record) return;
    setForm({ chief_complaint: record.chief_complaint, subjective_notes: record.subjective_notes, objective_notes: record.objective_notes, assessment: record.assessment, plan: record.plan, diagnosis_codes: record.diagnosis_codes, vitals_bp: record.vitals_bp, vitals_pulse: record.vitals_pulse, vitals_temp: record.vitals_temp, vitals_weight: record.vitals_weight, vitals_height: record.vitals_height });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_medical_record(id, form);
      setRecord(updated);
      setToast({ msg: 'Record updated', type: 'success' });
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!record) return <div className="empty-state"><div className="empty-state-icon">❌</div><div className="empty-state-text">Medical record not found</div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">Medical Record</div>
          <div className="detail-subtitle">{formatDate(record.encounter_date)} • <span className={`pill pill-${record.record_type}`}>{record.record_type.replace(/_/g, ' ')}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Patient & Provider</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{record.patient_name} ({record.patient_mrn})</div></div>
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{record.provider_name}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Vitals</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Blood Pressure</div><div className="detail-value">{record.vitals_bp || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Pulse</div><div className="detail-value">{record.vitals_pulse || '-'} bpm</div></div>
          <div className="detail-item"><div className="detail-label">Temperature</div><div className="detail-value">{record.vitals_temp || '-'} °F</div></div>
          <div className="detail-item"><div className="detail-label">Weight</div><div className="detail-value">{record.vitals_weight || '-'} lbs</div></div>
          <div className="detail-item"><div className="detail-label">Height</div><div className="detail-value">{record.vitals_height || '-'} in</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">SOAP Notes</h4>
        <div className="detail-item" style={{ marginBottom: 16 }}><div className="detail-label">Chief Complaint</div><div className="detail-value">{record.chief_complaint}</div></div>
        <div className="detail-item" style={{ marginBottom: 16 }}><div className="detail-label">Subjective</div><div className="detail-value">{record.subjective_notes || '-'}</div></div>
        <div className="detail-item" style={{ marginBottom: 16 }}><div className="detail-label">Objective</div><div className="detail-value">{record.objective_notes || '-'}</div></div>
        <div className="detail-item" style={{ marginBottom: 16 }}><div className="detail-label">Assessment</div><div className="detail-value">{record.assessment || '-'}</div></div>
        <div className="detail-item"><div className="detail-label">Plan</div><div className="detail-value">{record.plan || '-'}</div></div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Diagnosis</h4>
        <div className="detail-item"><div className="detail-label">Diagnosis Codes</div><div className="detail-value">{record.diagnosis_codes || '-'}</div></div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal wide" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Medical Record</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Chief Complaint</label><textarea className="form-textarea" value={form.chief_complaint || ''} onChange={e => setForm(f => ({ ...f, chief_complaint: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Subjective Notes</label><textarea className="form-textarea" value={form.subjective_notes || ''} onChange={e => setForm(f => ({ ...f, subjective_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Objective Notes</label><textarea className="form-textarea" value={form.objective_notes || ''} onChange={e => setForm(f => ({ ...f, objective_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Assessment</label><textarea className="form-textarea" value={form.assessment || ''} onChange={e => setForm(f => ({ ...f, assessment: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Plan</label><textarea className="form-textarea" value={form.plan || ''} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Diagnosis Codes</label><input className="form-input" value={form.diagnosis_codes || ''} onChange={e => setForm(f => ({ ...f, diagnosis_codes: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Blood Pressure</label><input className="form-input" placeholder="120/80" value={form.vitals_bp || ''} onChange={e => setForm(f => ({ ...f, vitals_bp: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Pulse</label><input type="number" className="form-input" value={form.vitals_pulse || ''} onChange={e => setForm(f => ({ ...f, vitals_pulse: e.target.value ? Number(e.target.value) : undefined }))} /></div>
                <div className="form-group"><label className="form-label">Temp (°F)</label><input type="number" step="0.1" className="form-input" value={form.vitals_temp || ''} onChange={e => setForm(f => ({ ...f, vitals_temp: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Weight (lbs)</label><input type="number" step="0.1" className="form-input" value={form.vitals_weight || ''} onChange={e => setForm(f => ({ ...f, vitals_weight: e.target.value ? Number(e.target.value) : undefined }))} /></div>
                <div className="form-group"><label className="form-label">Height (in)</label><input type="number" step="0.1" className="form-input" value={form.vitals_height || ''} onChange={e => setForm(f => ({ ...f, vitals_height: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}