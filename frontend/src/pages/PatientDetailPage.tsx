import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdate } from '../types';
import { PATIENT_STATUS_OPTIONS, INSURANCE_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_patient(id);
        setPatient(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, email: patient.email, phone: patient.phone, address_line1: patient.address_line1, address_line2: patient.address_line2, city: patient.city, state: patient.state, zip_code: patient.zip_code, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, insurance_status: patient.insurance_status, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, status: patient.status });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setToast('Patient updated');
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return <div className="error">Patient not found</div>;
  const statusCls = patient.status === 'active' ? 'pill-green' : patient.status === 'inactive' ? 'pill-gray' : 'pill-black';
  const insCls = patient.insurance_status === 'verified' ? 'pill-green' : patient.insurance_status === 'pending' ? 'pill-yellow' : patient.insurance_status === 'expired' ? 'pill-red' : 'pill-gray';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">{patient.first_name} {patient.last_name}</div>
          <div style={{ marginTop: '0.5rem' }}><span className={`pill ${statusCls}`}>{patient.status}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{patient.email || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{[patient.address_line1, patient.address_line2, patient.city, patient.state, patient.zip_code].filter(Boolean).join(', ') || '-'}</div></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Insurance</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{patient.insurance_provider || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Policy Number</div><div className="detail-value">{patient.insurance_policy_number || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${insCls}`}>{patient.insurance_status}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Emergency Contact</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{patient.emergency_contact_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.emergency_contact_phone || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(patient.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(patient.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Patient</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientUpdate['gender'] }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PatientUpdate['status'] }))}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Insurance Status</label><select className="form-select" value={form.insurance_status || ''} onChange={e => setForm(f => ({ ...f, insurance_status: e.target.value as PatientUpdate['insurance_status'] }))}>{INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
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