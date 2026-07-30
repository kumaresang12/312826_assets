import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, delete_patient } from '../api-client';
import { useAuth } from '../App';
import type { PatientResponse, PatientUpdateRequest, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdateRequest>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_patient(id);
        setPatient(data);
        setEditForm({
          first_name: data.first_name, last_name: data.last_name, middle_name: data.middle_name,
          preferred_name: data.preferred_name, date_of_birth: data.date_of_birth, gender: data.gender,
          mobile_phone: data.mobile_phone, email: data.email, alternate_phone: data.alternate_phone,
          address_line_1: data.address_line_1, address_line_2: data.address_line_2, city: data.city,
          state_province: data.state_province, postal_code: data.postal_code,
          emergency_contact_name: data.emergency_contact_name, emergency_contact_phone: data.emergency_contact_phone,
          emergency_contact_relationship: data.emergency_contact_relationship
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  const validateEdit = () => {
    const e: Record<string, string> = {};
    if (!editForm.first_name) e.first_name = 'Required';
    if (!editForm.last_name) e.last_name = 'Required';
    if (!editForm.date_of_birth) e.date_of_birth = 'Required';
    if (!editForm.mobile_phone) e.mobile_phone = 'Required';
    else if (!phoneRegex.test(editForm.mobile_phone)) e.mobile_phone = 'Invalid format';
    if (editForm.alternate_phone && !phoneRegex.test(editForm.alternate_phone)) e.alternate_phone = 'Invalid format';
    if (editForm.emergency_contact_phone && !phoneRegex.test(editForm.emergency_contact_phone)) e.emergency_contact_phone = 'Invalid format';
    if (editForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) e.email = 'Invalid email';
    if (!editForm.address_line_1) e.address_line_1 = 'Required';
    if (!editForm.city) e.city = 'Required';
    if (!editForm.state_province) e.state_province = 'Required';
    if (!editForm.postal_code) e.postal_code = 'Required';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };
  const handleUpdate = async () => {
    if (!id || !validateEdit()) return;
    setSaving(true);
    try {
      const cleanForm = { ...editForm };
      if (!cleanForm.middle_name) cleanForm.middle_name = null;
      if (!cleanForm.preferred_name) cleanForm.preferred_name = null;
      if (!cleanForm.email) cleanForm.email = null;
      if (!cleanForm.alternate_phone) cleanForm.alternate_phone = null;
      if (!cleanForm.address_line_2) cleanForm.address_line_2 = null;
      if (!cleanForm.emergency_contact_name) cleanForm.emergency_contact_name = null;
      if (!cleanForm.emergency_contact_phone) cleanForm.emergency_contact_phone = null;
      if (!cleanForm.emergency_contact_relationship) cleanForm.emergency_contact_relationship = null;
      const updated = await update_patient(id, cleanForm);
      setPatient(updated);
      setShowEditModal(false);
      setToast({ type: 'success', message: 'Patient updated successfully' });
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this patient?')) return;
    try {
      await delete_patient(id);
      navigate('/patients');
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
      setTimeout(() => setToast(null), 5000);
    }
  };
  const today = new Date().toISOString().split('T')[0];
  const minDob = new Date();
  minDob.setFullYear(minDob.getFullYear() - 120);
  const minDobStr = minDob.toISOString().split('T')[0];
  if (loading) return <><div className="topbar"><h1 className="page-title">Patient Details</h1></div><div className="content-area"><div className="card"><span className="loading-spinner"></span> Loading...</div></div></>;
  if (error) return <><div className="topbar"><h1 className="page-title">Patient Details</h1></div><div className="content-area"><div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div></>;
  if (!patient) return null;
  const genderClass = patient.gender === 'male' ? 'pill-blue' : patient.gender === 'female' ? 'pill-pink' : 'pill-gray';
  return (
    <>
      <div className="topbar">
        <h1 className="page-title">Patient Details</h1>
        <div className="action-buttons">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
          {isAdmin && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
        </div>
      </div>
      <div className="content-area">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <div>
              <h2 style={{ fontSize: 24 }}>{patient.first_name} {patient.middle_name ? patient.middle_name + ' ' : ''}{patient.last_name}</h2>
              <div style={{ color: 'var(--color-gray-500)', marginTop: 4 }}>Patient ID: <strong>{patient.patient_id}</strong></div>
            </div>
            <span className={`pill ${patient.is_active ? 'pill-green' : 'pill-red'}`} style={{ fontSize: 14, padding: '6px 16px' }}>
              {patient.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="detail-grid">
            <div className="detail-section">
              <h4 className="detail-section-title">Personal Information</h4>
              <div className="detail-row"><span className="detail-label">Preferred Name</span><span className="detail-value">{patient.preferred_name || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{patient.date_of_birth}</span></div>
              <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value"><span className={`pill ${genderClass}`}>{patient.gender}</span></span></div>
            </div>
            <div className="detail-section">
              <h4 className="detail-section-title">Contact Information</h4>
              <div className="detail-row"><span className="detail-label">Mobile Phone</span><span className="detail-value">{patient.mobile_phone}</span></div>
              <div className="detail-row"><span className="detail-label">Alternate Phone</span><span className="detail-value">{patient.alternate_phone || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{patient.email || '-'}</span></div>
            </div>
            <div className="detail-section">
              <h4 className="detail-section-title">Address</h4>
              <div className="detail-row"><span className="detail-label">Address Line 1</span><span className="detail-value">{patient.address_line_1}</span></div>
              <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{patient.address_line_2 || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{patient.city}</span></div>
              <div className="detail-row"><span className="detail-label">State/Province</span><span className="detail-value">{patient.state_province}</span></div>
              <div className="detail-row"><span className="detail-label">Postal Code</span><span className="detail-value">{patient.postal_code}</span></div>
            </div>
            <div className="detail-section">
              <h4 className="detail-section-title">Emergency Contact</h4>
              <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{patient.emergency_contact_name || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{patient.emergency_contact_phone || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Relationship</span><span className="detail-value">{patient.emergency_contact_relationship || '-'}</span></div>
            </div>
            <div className="detail-section">
              <h4 className="detail-section-title">Registration Info</h4>
              <div className="detail-row"><span className="detail-label">Registered By</span><span className="detail-value">{patient.registered_by_username || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(patient.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(patient.updated_at).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
        {showEditModal && (
          <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="modal" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Patient</h3>
                <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className={`form-input ${formErrors.first_name ? 'error' : ''}`} value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
                    {formErrors.first_name && <div className="form-error">{formErrors.first_name}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className={`form-input ${formErrors.last_name ? 'error' : ''}`} value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
                    {formErrors.last_name && <div className="form-error">{formErrors.last_name}</div>}
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Middle Name</label>
                    <input type="text" className="form-input" value={editForm.middle_name || ''} onChange={(e) => setEditForm({ ...editForm, middle_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Preferred Name</label>
                    <input type="text" className="form-input" value={editForm.preferred_name || ''} onChange={(e) => setEditForm({ ...editForm, preferred_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className={`form-input ${formErrors.date_of_birth ? 'error' : ''}`} value={editForm.date_of_birth || ''} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} max={today} min={minDobStr} />
                    {formErrors.date_of_birth && <div className="form-error">{formErrors.date_of_birth}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender <span className="required">*</span></label>
                    <select className="form-input" value={editForm.gender || ''} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as Gender })}>
                      {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Mobile Phone <span className="required">*</span></label>
                    <input type="tel" className={`form-input ${formErrors.mobile_phone ? 'error' : ''}`} value={editForm.mobile_phone || ''} onChange={(e) => setEditForm({ ...editForm, mobile_phone: e.target.value })} />
                    {formErrors.mobile_phone && <div className="form-error">{formErrors.mobile_phone}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alternate Phone</label>
                    <input type="tel" className={`form-input ${formErrors.alternate_phone ? 'error' : ''}`} value={editForm.alternate_phone || ''} onChange={(e) => setEditForm({ ...editForm, alternate_phone: e.target.value })} />
                    {formErrors.alternate_phone && <div className="form-error">{formErrors.alternate_phone}</div>}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className={`form-input ${formErrors.email ? 'error' : ''}`} value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                  {formErrors.email && <div className="form-error">{formErrors.email}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1 <span className="required">*</span></label>
                  <input type="text" className={`form-input ${formErrors.address_line_1 ? 'error' : ''}`} value={editForm.address_line_1 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_1: e.target.value })} />
                  {formErrors.address_line_1 && <div className="form-error">{formErrors.address_line_1}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={editForm.address_line_2 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_2: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City <span className="required">*</span></label>
                    <input type="text" className={`form-input ${formErrors.city ? 'error' : ''}`} value={editForm.city || ''} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
                    {formErrors.city && <div className="form-error">{formErrors.city}</div>}
                  </div>
                  <div className="form-group">
                    <label className="form-label">State/Province <span className="required">*</span></label>
                    <input type="text" className={`form-input ${formErrors.state_province ? 'error' : ''}`} value={editForm.state_province || ''} onChange={(e) => setEditForm({ ...editForm, state_province: e.target.value })} />
                    {formErrors.state_province && <div className="form-error">{formErrors.state_province}</div>}
                  </div>
                </div>
                <div className="form-group" style={{ maxWidth: 200 }}>
                  <label className="form-label">Postal Code <span className="required">*</span></label>
                  <input type="text" className={`form-input ${formErrors.postal_code ? 'error' : ''}`} value={editForm.postal_code || ''} onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value })} />
                  {formErrors.postal_code && <div className="form-error">{formErrors.postal_code}</div>}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input type="text" className="form-input" value={editForm.emergency_contact_name || ''} onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Relationship</label>
                    <input type="text" className="form-input" value={editForm.emergency_contact_relationship || ''} onChange={(e) => setEditForm({ ...editForm, emergency_contact_relationship: e.target.value })} />
                  </div>
                </div>
                <div className="form-group" style={{ maxWidth: 300 }}>
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="tel" className={`form-input ${formErrors.emergency_contact_phone ? 'error' : ''}`} value={editForm.emergency_contact_phone || ''} onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })} />
                  {formErrors.emergency_contact_phone && <div className="form-error">{formErrors.emergency_contact_phone}</div>}
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                  {saving ? <><span className="loading-spinner"></span> Saving...</> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </>
  );
}