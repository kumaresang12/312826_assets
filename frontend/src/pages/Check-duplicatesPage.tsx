import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, delete_patient } from '../api-client';
import type { PatientResponse, PatientUpdateRequest } from '../types';
import { GENDER_OPTIONS } from '../types';
type Gender = typeof GENDER_OPTIONS[number];
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAdmin = user?.role === 'admin';
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<PatientUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (id) loadPatient();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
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
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };
  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const calculateAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };
  const openEdit = () => {
    if (!patient) return;
    setForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      middle_name: patient.middle_name,
      preferred_name: patient.preferred_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      mobile_phone: patient.mobile_phone,
      email: patient.email,
      alternate_phone: patient.alternate_phone,
      address_line_1: patient.address_line_1,
      address_line_2: patient.address_line_2,
      city: patient.city,
      state_province: patient.state_province,
      postal_code: patient.postal_code,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      emergency_contact_relationship: patient.emergency_contact_relationship
    });
    setShowEdit(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_patient(id, form);
      setPatient(updated);
      setShowEdit(false);
      setToast('Patient updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to deactivate this patient?')) return;
    try {
      await delete_patient(id);
      navigate('/patients');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 40, width: 200, marginBottom: '1rem' }} />
        <div className="skeleton" style={{ height: 300 }} />
      </div>
    );
  }
  if (error || !patient) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>Error: {error || 'Patient not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/patients')}>Back to Patients</button>
      </div>
    );
  }
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <button className="btn btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="patient-number" style={{ fontSize: '1.5rem' }}>{patient.patient_number}</span>
            {patient.last_name}, {patient.first_name}
            <span className={`pill pill-${patient.is_active ? 'active' : 'inactive'}`}>{patient.is_active ? 'Active' : 'Inactive'}</span>
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit Patient</button>
          {isAdmin && <button className="btn btn-danger" onClick={handleDelete}>Deactivate</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Demographics</h3>
            <div className="detail-item">
              <div className="detail-label">Full Name</div>
              <div className="detail-value">
                {patient.first_name} {patient.middle_name ? patient.middle_name + ' ' : ''}{patient.last_name}
                {patient.preferred_name && <span style={{ color: 'var(--gray-500)' }}> (goes by {patient.preferred_name})</span>}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{formatDate(patient.date_of_birth)} ({calculateAge(patient.date_of_birth)} years old)</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Gender</div>
              <div className="detail-value"><span className={`pill pill-${patient.gender}`}>{patient.gender}</span></div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Contact Information</h3>
            <div className="detail-item">
              <div className="detail-label">Mobile Phone</div>
              <div className="detail-value">{patient.mobile_phone}</div>
            </div>
            {patient.alternate_phone && (
              <div className="detail-item">
                <div className="detail-label">Alternate Phone</div>
                <div className="detail-value">{patient.alternate_phone}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{patient.email || '—'}</div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Address</h3>
            <div className="detail-item">
              <div className="detail-value">
                {patient.address_line_1 || patient.address_line_2 || patient.city ? (
                  <>
                    {patient.address_line_1 && <div>{patient.address_line_1}</div>}
                    {patient.address_line_2 && <div>{patient.address_line_2}</div>}
                    <div>{[patient.city, patient.state_province, patient.postal_code].filter(Boolean).join(', ')}</div>
                  </>
                ) : '—'}
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3 className="detail-section-title">Emergency Contact</h3>
            {patient.emergency_contact_name ? (
              <>
                <div className="detail-item">
                  <div className="detail-label">Name</div>
                  <div className="detail-value">{patient.emergency_contact_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  <div className="detail-value">{patient.emergency_contact_phone || '—'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Relationship</div>
                  <div className="detail-value">{patient.emergency_contact_relationship || '—'}</div>
                </div>
              </>
            ) : <div className="detail-value">No emergency contact on file</div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="detail-section">
          <h3 className="detail-section-title">Record Information</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(patient.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{formatDateTime(patient.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient — {patient.patient_number}</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <h4 style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Demographics</h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="input form-input" value={form.first_name ?? ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="input form-input" value={form.last_name ?? ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="input form-input" value={form.middle_name ?? ''} onChange={e => setForm(f => ({ ...f, middle_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Name</label>
                  <input className="input form-input" value={form.preferred_name ?? ''} onChange={e => setForm(f => ({ ...f, preferred_name: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="input form-input" value={form.date_of_birth ?? ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="select form-input" value={form.gender ?? ''} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem', color: 'var(--gray-600)' }}>Contact Information</h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Mobile Phone</label>
                  <input type="tel" className="input form-input" value={form.mobile_phone ?? ''} onChange={e => setForm(f => ({ ...f, mobile_phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="input form-input" value={form.email ?? ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Alternate Phone</label>
                <input type="tel" className="input form-input" value={form.alternate_phone ?? ''} onChange={e => setForm(f => ({ ...f, alternate_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="input form-input" value={form.address_line_1 ?? ''} onChange={e => setForm(f => ({ ...f, address_line_1: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="input form-input" value={form.address_line_2 ?? ''} onChange={e => setForm(f => ({ ...f, address_line_2: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="input form-input" value={form.city ?? ''} onChange={e => setForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State/Province</label>
                  <input className="input form-input" value={form.state_province ?? ''} onChange={e => setForm(f => ({ ...f, state_province: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input className="input form-input" value={form.postal_code ?? ''} onChange={e => setForm(f => ({ ...f, postal_code: e.target.value || null }))} style={{ maxWidth: 200 }} />
              </div>
              <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem', color: 'var(--gray-600)' }}>Emergency Contact</h4>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input className="input form-input" value={form.emergency_contact_name ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="tel" className="input form-input" value={form.emergency_contact_phone ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Relationship</label>
                  <input className="input form-input" value={form.emergency_contact_relationship ?? ''} onChange={e => setForm(f => ({ ...f, emergency_contact_relationship: e.target.value || null }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>{toast}</div>}
    </div>
  );
}