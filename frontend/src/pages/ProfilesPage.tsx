import { useState, useEffect } from 'react';
import { get_own_profile, create_or_update_profile, submit_profile } from '../api-client';
import type { StudentProfileResponse, StudentProfileRequest, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
const COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France', 'India', 'Japan', 'Brazil', 'Mexico', 'Other'];
const genderLabels: Record<Gender, string> = {
  MALE: 'Male',
  FEMALE: 'Female',
  NON_BINARY: 'Non-binary',
  PREFER_NOT_TO_SAY: 'Prefer not to say'
};
export default function ProfilesPage() {
  const [profile, setProfile] = useState<StudentProfileResponse | null>(null);
  const [form, setForm] = useState<StudentProfileRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'MALE',
    phone_number: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    state_province: '',
    postal_code: '',
    country: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_own_profile();
        setProfile(data);
        setForm({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          date_of_birth: data.date_of_birth || '',
          gender: data.gender || 'MALE',
          phone_number: data.phone_number || '',
          address_line_1: data.address_line_1 || '',
          address_line_2: data.address_line_2 || '',
          city: data.city || '',
          state_province: data.state_province || '',
          postal_code: data.postal_code || '',
          country: data.country || ''
        });
      } catch (e) {
        console.log('No existing profile', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.first_name || form.first_name.length < 2) errs.first_name = 'First name must be at least 2 characters';
    if (!form.last_name || form.last_name.length < 2) errs.last_name = 'Last name must be at least 2 characters';
    if (!form.date_of_birth) errs.date_of_birth = 'Date of birth is required';
    if (!form.gender) errs.gender = 'Gender is required';
    if (!form.phone_number || form.phone_number.length < 10) errs.phone_number = 'Phone number must be at least 10 digits';
    if (!form.address_line_1) errs.address_line_1 = 'Address is required';
    if (!form.city) errs.city = 'City is required';
    if (!form.state_province) errs.state_province = 'State/Province is required';
    if (!form.postal_code) errs.postal_code = 'Postal code is required';
    if (!form.country) errs.country = 'Country is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };
  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const data = await create_or_update_profile(form);
      setProfile(data);
      setToast({ type: 'success', message: 'Profile saved successfully!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleSubmit = async () => {
    if (!window.confirm('Are you sure you want to submit your profile for review? You will not be able to edit it until reviewed.')) return;
    setSubmitting(true);
    try {
      const data = await submit_profile();
      setProfile(data);
      setToast({ type: 'success', message: 'Profile submitted for review!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const isReadOnly = profile?.status === 'PENDING_REVIEW' || profile?.status === 'APPROVED';
  const statusClass = profile?.status === 'DRAFT' ? 'draft' : profile?.status === 'PENDING_REVIEW' ? 'pending' : profile?.status === 'APPROVED' ? 'approved' : 'rejected';
  if (loading) return <div className="loading">Loading profile...</div>;
  return (
    <div>
      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}
      {profile?.status && (
        <div className={`status-banner ${statusClass}`}>
          <strong>Status:</strong> {profile.status.replace('_', ' ')}
          {profile.rejection_reason && (
            <div style={{ marginTop: '0.5rem' }}>
              <strong>Rejection Reason:</strong> {profile.rejection_reason}
            </div>
          )}
        </div>
      )}
      <div className="card">
        <div className="card-header">Profile Information</div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className={`form-input ${errors.first_name ? 'error' : ''}`}
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.first_name && <div className="form-error">{errors.first_name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className={`form-input ${errors.last_name ? 'error' : ''}`}
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.last_name && <div className="form-error">{errors.last_name}</div>}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input
                type="date"
                className={`form-input ${errors.date_of_birth ? 'error' : ''}`}
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.date_of_birth && <div className="form-error">{errors.date_of_birth}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Gender *</label>
              <select
                className={`form-select ${errors.gender ? 'error' : ''}`}
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                disabled={isReadOnly}
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>{genderLabels[g]}</option>
                ))}
              </select>
              {errors.gender && <div className="form-error">{errors.gender}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input
              type="tel"
              className={`form-input ${errors.phone_number ? 'error' : ''}`}
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              disabled={isReadOnly}
              placeholder="1234567890"
            />
            {errors.phone_number && <div className="form-error">{errors.phone_number}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Address Line 1 *</label>
            <input
              type="text"
              className={`form-input ${errors.address_line_1 ? 'error' : ''}`}
              value={form.address_line_1}
              onChange={(e) => setForm({ ...form, address_line_1: e.target.value })}
              disabled={isReadOnly}
            />
            {errors.address_line_1 && <div className="form-error">{errors.address_line_1}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Address Line 2</label>
            <input
              type="text"
              className="form-input"
              value={form.address_line_2 || ''}
              onChange={(e) => setForm({ ...form, address_line_2: e.target.value })}
              disabled={isReadOnly}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">City *</label>
              <input
                type="text"
                className={`form-input ${errors.city ? 'error' : ''}`}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.city && <div className="form-error">{errors.city}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">State/Province *</label>
              <input
                type="text"
                className={`form-input ${errors.state_province ? 'error' : ''}`}
                value={form.state_province}
                onChange={(e) => setForm({ ...form, state_province: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.state_province && <div className="form-error">{errors.state_province}</div>}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Postal Code *</label>
              <input
                type="text"
                className={`form-input ${errors.postal_code ? 'error' : ''}`}
                value={form.postal_code}
                onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                disabled={isReadOnly}
              />
              {errors.postal_code && <div className="form-error">{errors.postal_code}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Country *</label>
              <select
                className={`form-select ${errors.country ? 'error' : ''}`}
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                disabled={isReadOnly}
              >
                <option value="">Select a country</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.country && <div className="form-error">{errors.country}</div>}
            </div>
          </div>
          {!isReadOnly && (
            <div className="actions-row">
              <button className="btn btn-secondary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              {profile?.status === 'DRAFT' || profile?.status === 'REJECTED' || !profile?.status ? (
                <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit for Review'}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}