import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { Patient, PatientUpdate, PatientGender, PatientStatus, BloodType } from '../types';
import { PATIENT_STATUS_OPTIONS, PATIENT_GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const p = await get_patient(id);
        setPatient(p);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, email: patient.email, phone: patient.phone, address: patient.address,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone,
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      blood_type: patient.blood_type, allergies: patient.allergies, status: patient.status,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setToast('Patient updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  if (loading) return <div className="loading">Loading patient...</div>;
  if (error || !patient) return <div className="empty-state"><h3>{error || 'Patient not found'}</h3></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Details</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit Patient</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Patient #</span><span className="detail-value">{patient.patient_number}</span></div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.first_name} {patient.last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(patient.date_of_birth)}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}</span></div>
          <div className="detail-row"><span className="detail-label">Blood Type</span><span className="detail-value">{patient.blood_type || 'Unknown'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(patient.status)}</div>
        </div>
        <div className="detail-section">
          <h3>Contact Information</h3>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{patient.address || '—'}</span></div>
        </div>
        <div className="detail-section">
          <h3>Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.emergency_contact_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.emergency_contact_phone || '—'}</span></div>
        </div>
        <div className="detail-section">
          <h3>Insurance</h3>
          <div className="detail-row"><span className="detail-label">Provider</span><span className="detail-value">{patient.insurance_provider || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Policy #</span><span className="detail-value">{patient.insurance_policy_number || '—'}</span></div>
        </div>
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>Medical Notes</h3>
          <div className="detail-row"><span className="detail-label">Allergies</span><span className="detail-value">{patient.allergies || 'None recorded'}</span></div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Patient</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Gender</label>
                  <select className="form-select" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value as PatientGender })}>
                    {PATIENT_GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group full-width">
                  <label>Address</label>
                  <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={(e) => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={(e) => setForm({ ...form, blood_type: e.target.value as BloodType || null })}>
                    <option value="">Unknown</option>
                    {BLOOD_TYPE_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })}>
                    {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label>Allergies</label>
                  <textarea className="form-textarea" value={form.allergies || ''} onChange={(e) => setForm({ ...form, allergies: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}