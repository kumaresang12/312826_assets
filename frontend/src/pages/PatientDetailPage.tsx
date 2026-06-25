import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS, BLOOD_TYPE_OPTIONS } from '../types';
import type { PatientResponse, PatientUpdate, PatientStatus, Gender, BloodType } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: PatientStatus) {
  const map: Record<PatientStatus, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
  return map[status];
}
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<PatientUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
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
  const handleEdit = () => {
    if (!patient) return;
    setForm({ first_name: patient.first_name, last_name: patient.last_name, email: patient.email, phone: patient.phone, address: patient.address || '', blood_type: patient.blood_type as BloodType || undefined, allergies: patient.allergies, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number, status: patient.status });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const data = await update_patient(id, form);
      setPatient(data);
      setShowEdit(false);
      setToast('Patient updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!patient) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{patient.first_name} {patient.last_name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{patient.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{patient.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(patient.date_of_birth)}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(patient.status)}`}>{patient.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Blood Type</div><div className="detail-value">{patient.blood_type || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{patient.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{patient.emergency_contact_name || '-'} {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ''}</div></div>
          <div className="detail-item"><div className="detail-label">Insurance</div><div className="detail-value">{patient.insurance_provider || '-'} {patient.insurance_policy_number ? `(${patient.insurance_policy_number})` : ''}</div></div>
          <div className="detail-item"><div className="detail-label">No-Show Count</div><div className="detail-value">{patient.no_show_count}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(patient.created_at)}</div></div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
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
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Type</label>
                  <select className="form-select" value={form.blood_type || ''} onChange={e => setForm(f => ({ ...f, blood_type: e.target.value as BloodType || null }))}>
                    <option value="">Select</option>
                    {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PatientStatus }))}>
                    {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allergies</label>
                <textarea className="form-textarea" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value || null }))} />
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
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}