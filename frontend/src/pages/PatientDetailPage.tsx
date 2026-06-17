import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdateRequest } from '../types';
import { GENDER_OPTIONS, PATIENT_STATUS_OPTIONS, INSURANCE_STATUS_OPTIONS } from '../types';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}
function formatPhone(p: string) {
  const clean = p.replace(/\D/g, '');
  if (clean.length === 10) return `(${clean.slice(0,3)}) ${clean.slice(3,6)}-${clean.slice(6)}`;
  return p;
}
function getStatusPill(status?: string) {
  const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', deceased: 'pill-black' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status || 'N/A'}</span>;
}
function getInsurancePill(status?: string) {
  const colors: Record<string, string> = { verified: 'pill-green', pending: 'pill-yellow', expired: 'pill-red', none: 'pill-gray' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status || 'none'}</span>;
}
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PatientUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_patient(id);
      setPatient(data);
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
    if (!patient) return;
    setForm({
      first_name: patient.first_name, last_name: patient.last_name, date_of_birth: patient.date_of_birth,
      gender: patient.gender, phone: patient.phone, email: patient.email, address_line1: patient.address_line1,
      address_line2: patient.address_line2, city: patient.city, state: patient.state, zip_code: patient.zip_code,
      insurance_provider: patient.insurance_provider, insurance_policy_number: patient.insurance_policy_number,
      insurance_group_number: patient.insurance_group_number, insurance_status: patient.insurance_status,
      emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone,
      status: patient.status
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_patient(id, form);
      setToast({ msg: 'Patient updated', type: 'success' });
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!patient) return <div className="empty-state"><p>Patient not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{patient.first_name} {patient.last_name}</h1>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ color: 'var(--gray-500)' }}>MRN: {patient.mrn}</span>
            {getStatusPill(patient.status)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Personal Information</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">First Name</div><div className="detail-value">{patient.first_name}</div></div>
          <div className="detail-field"><div className="detail-label">Last Name</div><div className="detail-value">{patient.last_name}</div></div>
          <div className="detail-field"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(patient.date_of_birth)}</div></div>
          <div className="detail-field"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
          <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{formatPhone(patient.phone)}</div></div>
          <div className="detail-field"><div className="detail-label">Email</div><div className="detail-value">{patient.email || '-'}</div></div>
        </div>
        <h3 className="section-title">Address</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Address Line 1</div><div className="detail-value">{patient.address_line1 || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Address Line 2</div><div className="detail-value">{patient.address_line2 || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">City</div><div className="detail-value">{patient.city || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">State</div><div className="detail-value">{patient.state || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Zip Code</div><div className="detail-value">{patient.zip_code || '-'}</div></div>
        </div>
        <h3 className="section-title">Insurance</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Provider</div><div className="detail-value">{patient.insurance_provider || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Status</div><div className="detail-value">{getInsurancePill(patient.insurance_status)}</div></div>
          <div className="detail-field"><div className="detail-label">Policy Number</div><div className="detail-value">{patient.insurance_policy_number || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Group Number</div><div className="detail-value">{patient.insurance_group_number || '-'}</div></div>
        </div>
        <h3 className="section-title">Emergency Contact</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Name</div><div className="detail-value">{patient.emergency_contact_name || '-'}</div></div>
          <div className="detail-field"><div className="detail-label">Phone</div><div className="detail-value">{patient.emergency_contact_phone ? formatPhone(patient.emergency_contact_phone) : '-'}</div></div>
        </div>
        <h3 className="section-title">Record Info</h3>
        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">Created</div><div className="detail-value">{formatDate(patient.created_at)}</div></div>
          <div className="detail-field"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(patient.updated_at)}</div></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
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
                    <input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender || ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as PatientUpdateRequest['gender'] }))}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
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
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PatientUpdateRequest['status'] }))}>
                    {PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Status</label>
                  <select className="form-select" value={form.insurance_status || ''} onChange={e => setForm(f => ({ ...f, insurance_status: e.target.value as PatientUpdateRequest['insurance_status'] }))}>
                    {INSURANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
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