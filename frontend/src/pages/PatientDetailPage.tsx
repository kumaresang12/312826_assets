import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient } from '../api-client';
import type { PatientResponse, PatientUpdateRequest } from '../types';
import { GENDER_OPTIONS, STATUS_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PatientUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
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
    setForm({ first_name: patient.first_name, middle_name: patient.middle_name, last_name: patient.last_name, preferred_name: patient.preferred_name, date_of_birth: patient.date_of_birth, gender: patient.gender, mobile_phone: patient.mobile_phone, email: patient.email, alternate_phone: patient.alternate_phone, address_line1: patient.address_line1, address_line2: patient.address_line2, city: patient.city, state: patient.state, postal_code: patient.postal_code, emergency_contact_name: patient.emergency_contact_name, emergency_contact_phone: patient.emergency_contact_phone, emergency_contact_relationship: patient.emergency_contact_relationship, status: patient.status });
    setModalOpen(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setModalOpen(false);
      setToast('Patient updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ padding: 20, color: 'var(--danger)' }}>Error: {error}</div>;
  if (!patient) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 8 }}>← Back</button>
          <h2 className="page-title">{patient.first_name} {patient.last_name}</h2>
          <div style={{ color: 'var(--text-muted)' }}>{patient.patient_id} • <span className={`pill ${patient.status === 'active' ? 'pill-green' : 'pill-gray'}`}>{patient.status}</span></div>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Patient</button>
      </div>
      <div className="detail-grid">
        <div className="card detail-section">
          <h4 className="detail-section-title">Personal Information</h4>
          <div className="detail-row"><span className="detail-label">First Name</span><span className="detail-value">{patient.first_name}</span></div>
          <div className="detail-row"><span className="detail-label">Middle Name</span><span className="detail-value">{patient.middle_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Last Name</span><span className="detail-value">{patient.last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Preferred Name</span><span className="detail-value">{patient.preferred_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Age</span><span className="detail-value">{patient.age} years</span></div>
          <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value"><span className={`pill ${patient.gender === 'Male' ? 'pill-blue' : patient.gender === 'Female' ? 'pill-pink' : 'pill-gray'}`}>{patient.gender}</span></span></div>
        </div>
        <div className="card detail-section">
          <h4 className="detail-section-title">Contact Information</h4>
          <div className="detail-row"><span className="detail-label">Mobile Phone</span><span className="detail-value">{patient.mobile_phone}</span></div>
          <div className="detail-row"><span className="detail-label">Alternate Phone</span><span className="detail-value">{patient.alternate_phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '-'}</span></div>
        </div>
        <div className="card detail-section">
          <h4 className="detail-section-title">Address</h4>
          <div className="detail-row"><span className="detail-label">Address Line 1</span><span className="detail-value">{patient.address_line1}</span></div>
          <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{patient.address_line2 || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{patient.city}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{patient.state}</span></div>
          <div className="detail-row"><span className="detail-label">Postal Code</span><span className="detail-value">{patient.postal_code}</span></div>
        </div>
        <div className="card detail-section">
          <h4 className="detail-section-title">Emergency Contact</h4>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.emergency_contact_phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Relationship</span><span className="detail-value">{patient.emergency_contact_relationship || '-'}</span></div>
        </div>
        <div className="card detail-section">
          <h4 className="detail-section-title">System Information</h4>
          <div className="detail-row"><span className="detail-label">Registered By</span><span className="detail-value">{patient.registered_by_name}</span></div>
          <div className="detail-row"><span className="detail-label">Created At</span><span className="detail-value">{new Date(patient.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated At</span><span className="detail-value">{new Date(patient.updated_at).toLocaleString()}</span></div>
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
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Name</label>
                  <input className="form-input" value={form.preferred_name || ''} onChange={e => setForm({ ...form, preferred_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender <span className="required">*</span></label>
                  <select className="form-select" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as PatientUpdateRequest['gender'] })}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile Phone <span className="required">*</span></label>
                  <input type="tel" className="form-input" value={form.mobile_phone || ''} onChange={e => setForm({ ...form, mobile_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Alternate Phone</label>
                  <input type="tel" className="form-input" value={form.alternate_phone || ''} onChange={e => setForm({ ...form, alternate_phone: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address Line 1 <span className="required">*</span></label>
                  <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm({ ...form, address_line1: e.target.value })} />
                </div>
                <div className="form-group full">
                  <label className="form-label">Address Line 2</label>
                  <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm({ ...form, address_line2: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">City <span className="required">*</span></label>
                  <input className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State <span className="required">*</span></label>
                  <input className="form-input" value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code <span className="required">*</span></label>
                  <input className="form-input" value={form.postal_code || ''} onChange={e => setForm({ ...form, postal_code: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PatientUpdateRequest['status'] })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input className="form-input" value={form.emergency_contact_name || ''} onChange={e => setForm({ ...form, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="tel" className="form-input" value={form.emergency_contact_phone || ''} onChange={e => setForm({ ...form, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Relationship</label>
                  <input className="form-input" value={form.emergency_contact_relationship || ''} onChange={e => setForm({ ...form, emergency_contact_relationship: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}