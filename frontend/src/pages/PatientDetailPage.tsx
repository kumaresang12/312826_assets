import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdate } from '../types';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const p = await get_patient(id);
        setPatient(p);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, phone: patient.phone, email: patient.email, address: patient.address, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, allergies: patient.allergies, medical_notes: patient.medical_notes, status: patient.status });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setShowModal(false);
      setToast('Patient updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: '400px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!patient) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{patient.first_name} {patient.last_name}</h1>
          <p className="detail-subtitle">MRN: {patient.mrn}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Date of Birth</div><div className="detail-field-value">{formatDate(patient.date_of_birth)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Gender</div><div className="detail-field-value">{patient.gender}</div></div>
            <div className="detail-field"><div className="detail-field-label">Phone</div><div className="detail-field-value">{patient.phone}</div></div>
            <div className="detail-field"><div className="detail-field-label">Email</div><div className="detail-field-value">{patient.email || '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Address</div><div className="detail-field-value">{patient.address || '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Status</div><div className="detail-field-value"><span className={`pill pill-${patient.status === 'active' ? 'green' : patient.status === 'inactive' ? 'gray' : 'dark'}`}>{patient.status}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Emergency Contact</h3>
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Name</div><div className="detail-field-value">{patient.emergency_contact_name || '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Phone</div><div className="detail-field-value">{patient.emergency_contact_phone || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Insurance Information</h3>
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Provider</div><div className="detail-field-value">{patient.insurance_provider || '-'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Policy Number</div><div className="detail-field-value">{patient.insurance_policy_number || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Medical Information</h3>
          <div className="detail-field"><div className="detail-field-label">Allergies</div><div className="detail-field-value">{patient.allergies || 'None recorded'}</div></div>
          <div className="detail-field"><div className="detail-field-label">Medical Notes</div><div className="detail-field-value">{patient.medical_notes || 'No notes'}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as PatientUpdate['gender'] })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Medical Notes</label>
                <textarea className="form-textarea" value={form.medical_notes || ''} onChange={e => setForm({ ...form, medical_notes: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PatientUpdate['status'] })}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}