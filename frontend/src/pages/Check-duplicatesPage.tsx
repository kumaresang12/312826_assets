import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { check_patient_duplicates, create_patient } from '../api-client';
import type { PatientCreateRequest, DuplicateCheckResponse, PotentialDuplicate, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
export default function PatientRegistrationPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<PatientCreateRequest>({
    first_name: '', last_name: '', middle_name: '', preferred_name: '', date_of_birth: '', gender: 'male',
    mobile_phone: '', email: '', alternate_phone: '', address_line_1: '', address_line_2: '', city: '',
    state_province: '', postal_code: '', emergency_contact_name: '', emergency_contact_phone: '', emergency_contact_relationship: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [duplicates, setDuplicates] = useState<PotentialDuplicate[]>([]);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.first_name) e.first_name = 'First name is required';
    if (!form.last_name) e.last_name = 'Last name is required';
    if (!form.date_of_birth) e.date_of_birth = 'Date of birth is required';
    if (!form.mobile_phone) e.mobile_phone = 'Mobile phone is required';
    else if (!phoneRegex.test(form.mobile_phone)) e.mobile_phone = 'Invalid format. Use E.164 (e.g., +1234567890)';
    if (form.alternate_phone && !phoneRegex.test(form.alternate_phone)) e.alternate_phone = 'Invalid format';
    if (form.emergency_contact_phone && !phoneRegex.test(form.emergency_contact_phone)) e.emergency_contact_phone = 'Invalid format';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email format';
    if (!form.address_line_1) e.address_line_1 = 'Address is required';
    if (!form.city) e.city = 'City is required';
    if (!form.state_province) e.state_province = 'State/Province is required';
    if (!form.postal_code) e.postal_code = 'Postal code is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const handleCheckDuplicates = async () => {
    if (!form.first_name || !form.last_name || !form.date_of_birth) {
      setErrors({ first_name: !form.first_name ? 'Required' : '', last_name: !form.last_name ? 'Required' : '', date_of_birth: !form.date_of_birth ? 'Required' : '' });
      return;
    }
    setCheckingDuplicates(true);
    setApiError(null);
    try {
      const res = await check_patient_duplicates({ first_name: form.first_name, last_name: form.last_name, date_of_birth: form.date_of_birth });
      if (res.has_potential_duplicates) {
        setDuplicates(res.potential_duplicates);
        setShowDuplicateWarning(true);
      } else {
        setToast({ type: 'success', message: 'No duplicates found!' });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setCheckingDuplicates(false);
    }
  };
  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      const cleanForm = { ...form };
      if (!cleanForm.middle_name) cleanForm.middle_name = null;
      if (!cleanForm.preferred_name) cleanForm.preferred_name = null;
      if (!cleanForm.email) cleanForm.email = null;
      if (!cleanForm.alternate_phone) cleanForm.alternate_phone = null;
      if (!cleanForm.address_line_2) cleanForm.address_line_2 = null;
      if (!cleanForm.emergency_contact_name) cleanForm.emergency_contact_name = null;
      if (!cleanForm.emergency_contact_phone) cleanForm.emergency_contact_phone = null;
      if (!cleanForm.emergency_contact_relationship) cleanForm.emergency_contact_relationship = null;
      const patient = await create_patient(cleanForm);
      navigate(`/patients/${patient.id}`);
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const updateField = (field: keyof PatientCreateRequest, value: string) => {
    setForm({ ...form, [field]: value });
  };
  const today = new Date().toISOString().split('T')[0];
  const minDob = new Date();
  minDob.setFullYear(minDob.getFullYear() - 120);
  const minDobStr = minDob.toISOString().split('T')[0];
  return (
    <>
      <div className="topbar"><h1 className="page-title">Register New Patient</h1></div>
      <div className="content-area">
        <div className="card">
          {apiError && <div style={{ color: 'var(--color-danger)', marginBottom: 16 }}>{apiError}</div>}
          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: 16 }}>Personal Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input type="text" className={`form-input ${errors.first_name ? 'error' : ''}`} value={form.first_name} onChange={(e) => updateField('first_name', e.target.value)} />
                {errors.first_name && <div className="form-error">{errors.first_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input type="text" className={`form-input ${errors.last_name ? 'error' : ''}`} value={form.last_name} onChange={(e) => updateField('last_name', e.target.value)} />
                {errors.last_name && <div className="form-error">{errors.last_name}</div>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Middle Name</label>
                <input type="text" className="form-input" value={form.middle_name || ''} onChange={(e) => updateField('middle_name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Name</label>
                <input type="text" className="form-input" value={form.preferred_name || ''} onChange={(e) => updateField('preferred_name', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth <span className="required">*</span></label>
                <input type="date" className={`form-input ${errors.date_of_birth ? 'error' : ''}`} value={form.date_of_birth} onChange={(e) => updateField('date_of_birth', e.target.value)} max={today} min={minDobStr} />
                {errors.date_of_birth && <div className="form-error">{errors.date_of_birth}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Gender <span className="required">*</span></label>
                <select className="form-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}>
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div style={{ marginBottom: 24 }}>
              <button type="button" className="btn btn-secondary" onClick={handleCheckDuplicates} disabled={checkingDuplicates}>
                {checkingDuplicates ? <><span className="loading-spinner"></span> Checking...</> : 'Check for Duplicates'}
              </button>
            </div>
            <h3 style={{ marginBottom: 16 }}>Contact Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Mobile Phone <span className="required">*</span></label>
                <input type="tel" className={`form-input ${errors.mobile_phone ? 'error' : ''}`} value={form.mobile_phone} onChange={(e) => updateField('mobile_phone', e.target.value)} placeholder="+1234567890" />
                <div className="form-hint">Format: +1234567890 (E.164)</div>
                {errors.mobile_phone && <div className="form-error">{errors.mobile_phone}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Alternate Phone</label>
                <input type="tel" className={`form-input ${errors.alternate_phone ? 'error' : ''}`} value={form.alternate_phone || ''} onChange={(e) => updateField('alternate_phone', e.target.value)} placeholder="+1234567890" />
                {errors.alternate_phone && <div className="form-error">{errors.alternate_phone}</div>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email || ''} onChange={(e) => updateField('email', e.target.value)} />
              {errors.email && <div className="form-error">{errors.email}</div>}
            </div>
            <h3 style={{ marginBottom: 16 }}>Address</h3>
            <div className="form-group">
              <label className="form-label">Address Line 1 <span className="required">*</span></label>
              <input type="text" className={`form-input ${errors.address_line_1 ? 'error' : ''}`} value={form.address_line_1} onChange={(e) => updateField('address_line_1', e.target.value)} />
              {errors.address_line_1 && <div className="form-error">{errors.address_line_1}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 2</label>
              <input type="text" className="form-input" value={form.address_line_2 || ''} onChange={(e) => updateField('address_line_2', e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City <span className="required">*</span></label>
                <input type="text" className={`form-input ${errors.city ? 'error' : ''}`} value={form.city} onChange={(e) => updateField('city', e.target.value)} />
                {errors.city && <div className="form-error">{errors.city}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">State/Province <span className="required">*</span></label>
                <input type="text" className={`form-input ${errors.state_province ? 'error' : ''}`} value={form.state_province} onChange={(e) => updateField('state_province', e.target.value)} />
                {errors.state_province && <div className="form-error">{errors.state_province}</div>}
              </div>
            </div>
            <div className="form-group" style={{ maxWidth: 200 }}>
              <label className="form-label">Postal Code <span className="required">*</span></label>
              <input type="text" className={`form-input ${errors.postal_code ? 'error' : ''}`} value={form.postal_code} onChange={(e) => updateField('postal_code', e.target.value)} />
              {errors.postal_code && <div className="form-error">{errors.postal_code}</div>}
            </div>
            <h3 style={{ marginBottom: 16 }}>Emergency Contact</h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Name</label>
                <input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => updateField('emergency_contact_name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship</label>
                <input type="text" className="form-input" value={form.emergency_contact_relationship || ''} onChange={(e) => updateField('emergency_contact_relationship', e.target.value)} />
              </div>
            </div>
            <div className="form-group" style={{ maxWidth: 300 }}>
              <label className="form-label">Contact Phone</label>
              <input type="tel" className={`form-input ${errors.emergency_contact_phone ? 'error' : ''}`} value={form.emergency_contact_phone || ''} onChange={(e) => updateField('emergency_contact_phone', e.target.value)} placeholder="+1234567890" />
              {errors.emergency_contact_phone && <div className="form-error">{errors.emergency_contact_phone}</div>}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <><span className="loading-spinner"></span> Registering...</> : 'Register Patient'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/patients')}>Cancel</button>
            </div>
          </form>
        </div>
        {showDuplicateWarning && (
          <div className="modal-overlay" onClick={() => setShowDuplicateWarning(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Potential Duplicates Found</h3>
                <button className="modal-close" onClick={() => setShowDuplicateWarning(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="duplicate-warning">
                  <p><strong>Warning:</strong> The following patients have similar names and date of birth:</p>
                  {duplicates.map((d) => (
                    <div key={d.id} className="duplicate-item">
                      <div><strong>{d.patient_id}</strong>: {d.first_name} {d.last_name}</div>
                      <div>DOB: {d.date_of_birth}</div>
                      <div className="similarity-score">Similarity: {(d.similarity_score * 100).toFixed(0)}%</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowDuplicateWarning(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={() => { setShowDuplicateWarning(false); }}>Continue Anyway</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </>
  );
}