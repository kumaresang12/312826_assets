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
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_patient(id);
        setPatient(data);
        setError(null);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth, gender: patient.gender, phone: patient.phone, email: patient.email, address_line1: patient.address_line1, address_line2: patient.address_line2, city: patient.city, state: patient.state, zip_code: patient.zip_code, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, allergies: patient.allergies, status: patient.status });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setShowModal(false);
      setToast('Patient updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!patient) return <div className="empty-state"><p>Patient not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Personal Information</h3>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{patient.mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.first_name} {patient.last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{patient.gender}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(patient.status)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Contact Information</h3>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{[patient.address_line1, patient.address_line2, patient.city, patient.state, patient.zip_code].filter(Boolean).join(', ') || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3>Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.emergency_contact_phone || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3>Insurance</h3>
          <div className="detail-row"><span className="detail-label">Provider</span><span className="detail-value">{patient.insurance_provider || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Policy #</span><span className="detail-value">{patient.insurance_policy_number || '-'}</span></div>
        </div>
        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h3>Medical</h3>
          <div className="detail-row"><span className="detail-label">Allergies</span><span className="detail-value">{patient.allergies || 'None reported'}</span></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name</label><input value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label>Last Name</label><input value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Date of Birth</label><input type="date" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label>Gender</label><select value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as PatientUpdate['gender'] })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Phone</label><input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="form-group"><label>Email</label><input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Status</label><select value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PatientUpdate['status'] })}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Address Line 1</label><input value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value })} /></div>
              <div className="form-group"><label>Address Line 2</label><input value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>City</label><input value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
                <div className="form-group"><label>State</label><input value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Zip Code</label><input value={form.zip_code || ''} onChange={e => setForm({ ...form, zip_code: e.target.value })} /></div>
              <div className="form-row">
                <div className="form-group"><label>Emergency Contact</label><input value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} /></div>
                <div className="form-group"><label>Emergency Phone</label><input value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Insurance Provider</label><input value={form.insurance_provider || ''} onChange={e => setForm({ ...form, insurance_provider: e.target.value })} /></div>
                <div className="form-group"><label>Policy Number</label><input value={form.insurance_policy_number || ''} onChange={e => setForm({ ...form, insurance_policy_number: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Allergies</label><textarea value={form.allergies || ''} onChange={e => setForm({ ...form, allergies: e.target.value })} /></div>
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