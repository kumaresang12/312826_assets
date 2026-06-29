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
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadPatient = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_patient(id);
      setPatient(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPatient(); }, [id]);

  const openEdit = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, phone: patient.phone, email: patient.email, address: patient.address,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone,
      allergies: patient.allergies, medical_history: patient.medical_history,
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      status: patient.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_patient(id, form);
      setToast('Patient updated');
      setModalOpen(false);
      loadPatient();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!patient) return <div className="card"><p>Patient not found</p></div>;

  return (
    <div className="detail-page">
      <div className="card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title">{patient.first_name} {patient.last_name}</h2>
            <p className="detail-subtitle">MRN: {patient.mrn}</p>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
        <div className="detail-section">
          <h4>Demographics</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Status</div><div className="value"><span className={`status-pill status-${patient.status}`}>{patient.status}</span></div></div>
            <div className="detail-item"><div className="label">Date of Birth</div><div className="value">{formatDate(patient.date_of_birth)}</div></div>
            <div className="detail-item"><div className="label">Gender</div><div className="value">{patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)}</div></div>
            <div className="detail-item"><div className="label">Phone</div><div className="value">{patient.phone}</div></div>
            <div className="detail-item"><div className="label">Email</div><div className="value">{patient.email || '-'}</div></div>
            <div className="detail-item"><div className="label">Address</div><div className="value">{patient.address || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Emergency Contact</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Name</div><div className="value">{patient.emergency_contact_name || '-'}</div></div>
            <div className="detail-item"><div className="label">Phone</div><div className="value">{patient.emergency_contact_phone || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Medical Information</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Allergies</div><div className="value">{patient.allergies || 'None reported'}</div></div>
            <div className="detail-item"><div className="label">Medical History</div><div className="value">{patient.medical_history || 'None recorded'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Insurance</h4>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Provider</div><div className="value">{patient.insurance_provider || '-'}</div></div>
            <div className="detail-item"><div className="label">Policy Number</div><div className="value">{patient.insurance_policy_number || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h4>Quick Links</h4>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/appointments?patient_id=${patient.id}`)}>View Appointments</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/invoices?patient_id=${patient.id}`)}>View Invoices</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Patient</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>First Name</label>
                  <input type="text" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input type="text" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Date of Birth</label>
                  <input type="date" value={form.date_of_birth || ''} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Gender</label>
                  <select value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value as typeof form.gender })}>
                    {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phone</label>
                  <input type="tel" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {PATIENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Address</label>
                <textarea value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input type="text" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Phone</label>
                  <input type="tel" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label>Allergies</label>
                <textarea value={form.allergies || ''} onChange={(e) => setForm({ ...form, allergies: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label>Medical History</label>
                <textarea value={form.medical_history || ''} onChange={(e) => setForm({ ...form, medical_history: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Insurance Provider</label>
                  <input type="text" value={form.insurance_provider || ''} onChange={(e) => setForm({ ...form, insurance_provider: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label>Policy Number</label>
                  <input type="text" value={form.insurance_policy_number || ''} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}