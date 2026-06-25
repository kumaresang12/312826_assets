import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdate } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_patient(id);
        setPatient(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      email: patient.email || undefined,
      phone: patient.phone,
      address: patient.address || undefined,
      emergency_contact_name: patient.emergency_contact_name || undefined,
      emergency_contact_phone: patient.emergency_contact_phone || undefined,
      insurance_provider: patient.insurance_provider || undefined,
      insurance_policy_number: patient.insurance_policy_number || undefined,
      allergies: patient.allergies || undefined,
      notes: patient.notes || undefined,
      status: patient.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setToast('Patient updated successfully');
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
  if (loading) return <div className="loading">Loading patient...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!patient) return <div className="card">Patient not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{patient.first_name} {patient.last_name}</h1>
          <div className="detail-subtitle">Patient #{patient.patient_number}</div>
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
              <h3 className="detail-section-title">Personal Information</h3>
              <div className="detail-field"><div className="detail-label">Date of Birth</div><div className="detail-value">{patient.date_of_birth}</div></div>
              <div className="detail-field"><div className="detail-label">Gender</div><div className="detail-value"><span className={`pill pill-${patient.gender}`}>{patient.gender}</span></div></div>
              <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${patient.status}`}>{patient.status}</span></div></div>
            </div>
            <div className="detail-section">
              <h3 className="detail-section-title">Contact Information</h3>
              <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{patient.phone || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Email</div><div className="detail-value">{patient.email || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Address</div><div className="detail-value">{patient.address || '-'}</div></div>
            </div>
          </div>
          <div>
            <div className="detail-section">
              <h3 className="detail-section-title">Emergency Contact</h3>
              <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">{patient.emergency_contact_name || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{patient.emergency_contact_phone || '-'}</div></div>
            </div>
            <div className="detail-section">
              <h3 className="detail-section-title">Insurance</h3>
              <div className="detail-field"><div className="detail-label">Provider</div><div className="detail-value">{patient.insurance_provider || '-'}</div></div>
              <div className="detail-field"><div className="detail-label">Policy Number</div><div className="detail-value">{patient.insurance_policy_number || '-'}</div></div>
            </div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Medical Information</h3>
          <div className="detail-field"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || 'None reported'}</div></div>
          <div className="detail-field"><div className="detail-label">Notes</div><div className="detail-value">{patient.notes || '-'}</div></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value as PatientUpdate['gender'] })}>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as PatientUpdate['status'] })}>
                    {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={(e) => setForm({ ...form, insurance_provider: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value || undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Allergies</label>
                  <textarea className="form-textarea" value={form.allergies || ''} onChange={(e) => setForm({ ...form, allergies: e.target.value || undefined })} />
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