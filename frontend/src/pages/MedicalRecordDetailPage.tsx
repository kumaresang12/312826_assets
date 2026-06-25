import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_medical_record, update_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordUpdate } from '../types';
import { RECORD_TYPE_OPTIONS } from '../types';
export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MedicalRecordUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_medical_record(id);
        setRecord(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!record) return;
    setForm({
      record_type: record.record_type,
      record_date: record.record_date,
      chief_complaint: record.chief_complaint || undefined,
      diagnosis: record.diagnosis || undefined,
      treatment_plan: record.treatment_plan || undefined,
      medications: record.medications || undefined,
      vital_signs: record.vital_signs || undefined,
      lab_results: record.lab_results || undefined,
      notes: record.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_medical_record(id, form);
      setRecord(updated);
      setToast('Record updated successfully');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading record...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!record) return <div className="card">Record not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Medical Record #{record.record_number}</h1>
          <div className="detail-subtitle">{record.record_date} • <span className={`pill pill-${record.record_type}`}>{record.record_type}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Patient & Provider</h3>
              <div className="detail-field">
                <div className="detail-label">Patient</div>
                <div className="detail-value"><a className="detail-link" onClick={() => navigate(`/patients/${record.patient_id}`)}>{record.patient_name}</a></div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Provider</div>
                <div className="detail-value"><a className="detail-link" onClick={() => navigate(`/providers/${record.provider_id}`)}>{record.provider_name}</a></div>
              </div>
            </div>
            <div className="detail-section">
              <h3 className="detail-section-title">Clinical Information</h3>
              <div className="detail-field"><div className="detail-label">Chief Complaint</div><div className="detail-value">{record.chief_complaint || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Diagnosis</div><div className="detail-value">{record.diagnosis || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Medications</div><div className="detail-value">{record.medications || '-'}</div></div>
            </div>
          </div>
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Vitals & Labs</h3>
              <div className="detail-field"><div className="detail-label">Vital Signs</div><div className="detail-value">{record.vital_signs || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Lab Results</div><div className="detail-value">{record.lab_results || '-'}</div></div>
            </div>
            <div className="detail-section">
              <h3 className="detail-section-title">Treatment Plan</h3>
              <div className="detail-value">{record.treatment_plan || '-'}</div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Notes</h3>
          <div className="detail-value">{record.notes || 'No additional notes'}</div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Medical Record</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Record Type</label>
                  <select className="form-select" value={form.record_type || ''} onChange={(e) => setForm({ ...form, record_type: e.target.value as MedicalRecordUpdate['record_type'] })}>
                    {RECORD_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Record Date</label>
                  <input type="date" className="form-input" value={form.record_date || ''} onChange={(e) => setForm({ ...form, record_date: e.target.value })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Chief Complaint</label>
                  <input className="form-input" value={form.chief_complaint || ''} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Diagnosis</label>
                  <input className="form-input" value={form.diagnosis || ''} onChange={(e) => setForm({ ...form, diagnosis: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Treatment Plan</label>
                  <textarea className="form-textarea" value={form.treatment_plan || ''} onChange={(e) => setForm({ ...form, treatment_plan: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Medications</label>
                  <input className="form-input" value={form.medications || ''} onChange={(e) => setForm({ ...form, medications: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Vital Signs</label>
                  <input className="form-input" value={form.vital_signs || ''} onChange={(e) => setForm({ ...form, vital_signs: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Lab Results</label>
                  <textarea className="form-textarea" value={form.lab_results || ''} onChange={(e) => setForm({ ...form, lab_results: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}