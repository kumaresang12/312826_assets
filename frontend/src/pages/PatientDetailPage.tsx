import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdate } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const p = await get_patient(id);
        setPatient(p);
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
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, phone: patient.phone, email: patient.email, address_street: patient.address_street, address_city: patient.address_city, address_state: patient.address_state, address_zip: patient.address_zip, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, allergies: patient.allergies, notes: patient.notes, status: patient.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setToast({ msg: 'Patient updated', type: 'success' });
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!patient) return <div className="empty-state"><div className="empty-state-icon">❌</div><div className="empty-state-text">Patient not found</div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">{patient.last_name}, {patient.first_name}</div>
          <div className="detail-subtitle">MRN: {patient.mrn} • <span className={`pill pill-${patient.status}`}>{patient.status}</span></div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Demographics</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(patient.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{patient.email}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Address</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Street</div><div className="detail-value">{patient.address_street || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{patient.address_city || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{patient.address_state || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">ZIP</div><div className="detail-value">{patient.address_zip || '-'}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Emergency Contact</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{patient.emergency_contact_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.emergency_contact_phone || '-'}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Insurance</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Provider</div><div className="detail-value">{patient.insurance_provider || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Policy Number</div><div className="detail-value">{patient.insurance_policy_number || '-'}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Medical Info</h4>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || 'None recorded'}</div></div>
          <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{patient.notes || '-'}</div></div>
        </div>
      </div>
      <div className="detail-section">
        <h4 className="detail-section-title">Quick Links</h4>
        <div style={{ display: 'flex', gap: 16 }}>
          <span className="link" onClick={() => navigate(`/appointments?patient_id=${patient.id}`)}>View Appointments →</span>
          <span className="link" onClick={() => navigate(`/medical-records?patient_id=${patient.id}`)}>View Medical Records →</span>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientUpdate['gender'] }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Street Address</label><input className="form-input" value={form.address_street || ''} onChange={e => setForm(f => ({ ...f, address_street: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">City</label><input className="form-input" value={form.address_city || ''} onChange={e => setForm(f => ({ ...f, address_city: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">State</label><input className="form-input" value={form.address_state || ''} onChange={e => setForm(f => ({ ...f, address_state: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">ZIP</label><input className="form-input" value={form.address_zip || ''} onChange={e => setForm(f => ({ ...f, address_zip: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Emergency Contact Name</label><input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Phone</label><input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Insurance Provider</label><input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Policy Number</label><input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Allergies</label><textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PatientUpdate['status'] }))}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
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