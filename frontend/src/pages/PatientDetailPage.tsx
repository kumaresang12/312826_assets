import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import type { PatientResponse, PatientUpdate } from '../types';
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
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, phone: patient.phone, email: patient.email, address_line1: patient.address_line1,
      address_line2: patient.address_line2, city: patient.city, state: patient.state, zip_code: patient.zip_code,
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone,
      status: patient.status
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data = await update_patient(id, form);
      setPatient(data);
      setShowModal(false);
      showToast('Patient updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  if (loading) return <div className="loading">Loading patient details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return <div className="error">Patient not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3>Basic Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><label>MRN</label><span>{patient.mrn}</span></div>
            <div className="detail-item"><label>Name</label><span>{patient.first_name} {patient.last_name}</span></div>
            <div className="detail-item"><label>Date of Birth</label><span>{formatDate(patient.date_of_birth)}</span></div>
            <div className="detail-item"><label>Gender</label><span>{patient.gender.replace('_', ' ')}</span></div>
            <div className="detail-item"><label>Status</label>{getStatusPill(patient.status)}</div>
          </div>
        </div>
        <div className="detail-section">
          <h3>Contact Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><label>Phone</label><span>{patient.phone}</span></div>
            <div className="detail-item"><label>Email</label><span>{patient.email}</span></div>
            <div className="detail-item"><label>Address</label><span>{patient.address_line1}{patient.address_line2 ? `, ${patient.address_line2}` : ''}</span></div>
            <div className="detail-item"><label>City, State ZIP</label><span>{patient.city}, {patient.state} {patient.zip_code}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <h3>Insurance Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><label>Provider</label><span>{patient.insurance_provider || '-'}</span></div>
            <div className="detail-item"><label>Policy Number</label><span>{patient.insurance_policy_number || '-'}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <h3>Emergency Contact</h3>
          <div className="detail-grid">
            <div className="detail-item"><label>Name</label><span>{patient.emergency_contact_name || '-'}</span></div>
            <div className="detail-item"><label>Phone</label><span>{patient.emergency_contact_phone || '-'}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <h3>Record Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><label>Created</label><span>{formatDate(patient.created_at)}</span></div>
            <div className="detail-item"><label>Last Updated</label><span>{formatDate(patient.updated_at)}</span></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientUpdate['gender'] }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PatientUpdate['status'] }))}>
                  {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input className="form-input" value={form.insurance_provider || ''} onChange={e => setForm(f => ({ ...f, insurance_provider: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Policy Number</label>
                  <input className="form-input" value={form.insurance_policy_number || ''} onChange={e => setForm(f => ({ ...f, insurance_policy_number: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}