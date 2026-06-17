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
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<MedicalRecordUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_medical_record(id);
        setRecord(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!record) return;
    setForm({ title: record.title, content: record.content, diagnosis_codes: record.diagnosis_codes, medications: record.medications });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_medical_record(id, form);
      setRecord(updated);
      setToast('Record updated');
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!record) return <div className="error">Record not found</div>;
  const typeCls = record.record_type === 'clinical_note' ? 'pill-blue' : record.record_type === 'lab_result' ? 'pill-green' : record.record_type === 'prescription' ? 'pill-orange' : 'pill-red';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">{record.title}</div>
          <div style={{ marginTop: '0.5rem' }}><span className={`pill ${typeCls}`}>{record.record_type.replace('_', ' ')}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Date</div><div className="detail-value">{new Date(record.record_date).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Patient</div><div className="detail-value">{record.patient_name}</div></div>
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{record.provider_name}</div></div>
          <div className="detail-item"><div className="detail-label">Diagnosis Codes</div><div className="detail-value">{record.diagnosis_codes || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Medications</div><div className="detail-value">{record.medications || '-'}</div></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Content</div>
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{record.content || 'No content'}</div>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(record.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(record.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Record</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Content</label><textarea className="form-textarea" style={{ minHeight: '150px' }} value={form.content || ''} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Diagnosis Codes</label><input className="form-input" value={form.diagnosis_codes || ''} onChange={e => setForm(f => ({ ...f, diagnosis_codes: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Medications</label><input className="form-input" value={form.medications || ''} onChange={e => setForm(f => ({ ...f, medications: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}