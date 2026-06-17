import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_medical_record, update_medical_record, delete_medical_record } from '../api-client';
import type { MedicalRecordResponse, MedicalRecordUpdateRequest } from '../types';
function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function getTypePill(type: string) {
  const colors: Record<string, string> = { observation: 'pill-blue', condition: 'pill-red', medication: 'pill-purple', procedure: 'pill-orange', lab_result: 'pill-teal', clinical_note: 'pill-gray' };
  return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
}
export default function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<MedicalRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<MedicalRecordUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_medical_record(id);
      setRecord(data);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!record) return;
    setForm({ title: record.title, description: record.description, icd_code: record.icd_code, cpt_code: record.cpt_code, value: record.value, unit: record.unit });
    setShowModal(true);
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this record?')) return;
    try {
      await delete_medical_record(id);
      setToast({ msg: 'Record deleted', type: 'success' });
      navigate('/medical-records');
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_medical_record(id, form);
      setToast({ msg: 'Record updated', type: 'success' });
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!record) return <div className="empty-state"><p>Record not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{record.title}</h1>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {getTypePill(record.record_type)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Record Information</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Type</div><div className="detail-value">{getTypePill(record.record_type)}</div></div>
          <div className="detail-field"><div className="detail-label">Recorded At</div><div className="detail-value">{formatDateTime(record.recorded_at)}</div></div>
          <div className="detail-field"><div className="detail-label">Title</div><div className="detail-value">{record.title}</div></div>
        </div>
        <h3 className="section-title">Patient</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">{record.patient_name}</div></div>
        </div>
        <h3 className="section-title">Provider</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">Dr. {record.provider_name}</div></div>
        </div>
        <h3 className="section-title">Clinical Details</h3>
        <div className="detail-field" style={{ marginBottom: '1rem' }}><div className="detail-label">Description</div><div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{record.description || '-'}</div></div>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">ICD Code</div><div className="detail-value">{record.icd_code || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">CPT Code</div><div className="detail-value">{record.cpt_code || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Value</div><div className="detail-value">{record.value || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Unit</div><div className="detail-value">{record.unit || '-'}</div></div>
        </div>
        <h3 className="section-title">Record Info</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(record.created_at)}</div></div>
          <div className="detail-field"><div className="detail-label">Updated</div><div className="detail-value">{formatDateTime(record.updated_at)}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Record</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || undefined }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">ICD Code</label>
                    <input className="form-input" value={form.icd_code || ''} onChange={e => setForm(f => ({ ...f, icd_code: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CPT Code</label>
                    <input className="form-input" value={form.cpt_code || ''} onChange={e => setForm(f => ({ ...f, cpt_code: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value</label>
                    <input className="form-input" value={form.value || ''} onChange={e => setForm(f => ({ ...f, value: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input className="form-input" value={form.unit || ''} onChange={e => setForm(f => ({ ...f, unit: e.target.value || undefined }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}