import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_profile, update_profile, delete_profile, get_education_background, update_education_background, get_notification_preferences, update_notification_preferences } from '../api-client';
import type { ProfileResponse, UpdateProfileRequest, EducationBackgroundResponse, UpdateEducationRequest, NotificationPreferencesResponse, UpdatePreferencesRequest, EducationLevel } from '../types';
import { EDUCATION_LEVEL_OPTIONS } from '../types';
export default function ProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [education, setEducation] = useState<EducationBackgroundResponse | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferencesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [editEducationModal, setEditEducationModal] = useState(false);
  const [editPreferencesModal, setEditPreferencesModal] = useState(false);
  const [profileForm, setProfileForm] = useState<UpdateProfileRequest>({});
  const [educationForm, setEducationForm] = useState<UpdateEducationRequest>({});
  const [preferencesForm, setPreferencesForm] = useState<UpdatePreferencesRequest>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const profileData = await get_profile(id);
        setProfile(profileData);
        setProfileForm({
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          date_of_birth: profileData.date_of_birth,
          phone_number: profileData.phone_number,
          country: profileData.country,
          region: profileData.region
        });
        try {
          const eduData = await get_education_background(id);
          setEducation(eduData);
          setEducationForm({
            education_level: eduData.education_level,
            field_of_study: eduData.field_of_study,
            school_name: eduData.school_name,
            grade_level: eduData.grade_level,
            gpa: eduData.gpa,
            program: eduData.program
          });
        } catch { /* education may not exist */ }
        try {
          const prefData = await get_notification_preferences(id);
          setPreferences(prefData);
          setPreferencesForm({
            email_notifications: prefData.email_notifications,
            sms_notifications: prefData.sms_notifications,
            marketing_consent: prefData.marketing_consent
          });
        } catch { /* preferences may not exist */ }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);
  const handleUpdateProfile = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_profile(id, profileForm);
      setProfile(updated);
      setEditProfileModal(false);
      setToast('Profile updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateEducation = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_education_background(id, educationForm);
      setEducation(updated);
      setEditEducationModal(false);
      setToast('Education updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdatePreferences = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_notification_preferences(id, preferencesForm);
      setPreferences(updated);
      setEditPreferencesModal(false);
      setToast('Preferences updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Delete this profile? This action cannot be undone.')) return;
    try {
      await delete_profile(id);
      navigate('/students');
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };
  if (loading) {
    return (
      <div className="card">
        <div className="skeleton skeleton-text" style={{ width: '40%', height: '2rem' }} />
        <div className="skeleton skeleton-text" style={{ width: '100%', marginTop: '2rem' }} />
        <div className="skeleton skeleton-text" style={{ width: '100%' }} />
        <div className="skeleton skeleton-text" style={{ width: '80%' }} />
      </div>
    );
  }
  if (error || !profile) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>Error: {error || 'Profile not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/students')} style={{ marginTop: '1rem' }}>
          Back to Students
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{profile.first_name} {profile.last_name}</h1>
          <span className={`pill pill-${profile.status}`}>{profile.status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="detail-section-title" style={{ margin: 0, border: 0, padding: 0 }}>Personal Information</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => setEditProfileModal(true)}>Edit Profile</button>
        </div>
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">First Name</div>
            <div className="detail-value">{profile.first_name}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Last Name</div>
            <div className="detail-value">{profile.last_name}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{profile.date_of_birth}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{profile.phone_number || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Country</div>
            <div className="detail-value">{profile.country}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Region</div>
            <div className="detail-value">{profile.region || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(profile.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(profile.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="detail-section-title" style={{ margin: 0, border: 0, padding: 0 }}>Education</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => setEditEducationModal(true)}>Edit Education</button>
        </div>
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Education Level</div>
            <div className="detail-value">{education?.education_level?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || profile.education_level?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Field of Study</div>
            <div className="detail-value">{education?.field_of_study || profile.field_of_study || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">School Name</div>
            <div className="detail-value">{education?.school_name || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Grade Level</div>
            <div className="detail-value">{education?.grade_level || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">GPA</div>
            <div className="detail-value">{education?.gpa ?? '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Program</div>
            <div className="detail-value">{education?.program || '-'}</div>
          </div>
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="detail-section-title" style={{ margin: 0, border: 0, padding: 0 }}>Notification Preferences</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => setEditPreferencesModal(true)}>Edit Preferences</button>
        </div>
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Email Notifications</div>
            <div className="detail-value">{preferences?.email_notifications ? '✓ Enabled' : '✗ Disabled'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">SMS Notifications</div>
            <div className="detail-value">{preferences?.sms_notifications ? '✓ Enabled' : '✗ Disabled'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Marketing Consent</div>
            <div className="detail-value">{preferences?.marketing_consent ? '✓ Enabled' : '✗ Disabled'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Terms Accepted</div>
            <div className="detail-value">{profile.terms_accepted ? '✓ Yes' : '✗ No'}</div>
          </div>
        </div>
      </div>
      {editProfileModal && (
        <div className="modal-overlay" onClick={() => setEditProfileModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button className="modal-close" onClick={() => setEditProfileModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" className="form-input" value={profileForm.first_name || ''}
                  onChange={e => setProfileForm({ ...profileForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" className="form-input" value={profileForm.last_name || ''}
                  onChange={e => setProfileForm({ ...profileForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input type="date" className="form-input" value={profileForm.date_of_birth || ''}
                  onChange={e => setProfileForm({ ...profileForm, date_of_birth: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="tel" className="form-input" value={profileForm.phone_number || ''}
                  onChange={e => setProfileForm({ ...profileForm, phone_number: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Country *</label>
                <input type="text" className="form-input" value={profileForm.country || ''}
                  onChange={e => setProfileForm({ ...profileForm, country: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input type="text" className="form-input" value={profileForm.region || ''}
                  onChange={e => setProfileForm({ ...profileForm, region: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditProfileModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateProfile} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editEducationModal && (
        <div className="modal-overlay" onClick={() => setEditEducationModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Education</h3>
              <button className="modal-close" onClick={() => setEditEducationModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Education Level</label>
                <select className="form-select" value={educationForm.education_level || ''}
                  onChange={e => setEducationForm({ ...educationForm, education_level: e.target.value as EducationLevel })}>
                  <option value="">Select...</option>
                  {EDUCATION_LEVEL_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Field of Study</label>
                <input type="text" className="form-input" value={educationForm.field_of_study || ''}
                  onChange={e => setEducationForm({ ...educationForm, field_of_study: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">School Name</label>
                <input type="text" className="form-input" value={educationForm.school_name || ''}
                  onChange={e => setEducationForm({ ...educationForm, school_name: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <input type="text" className="form-input" value={educationForm.grade_level || ''}
                  onChange={e => setEducationForm({ ...educationForm, grade_level: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">GPA (0-5)</label>
                <input type="number" className="form-input" min="0" max="5" step="0.01" value={educationForm.gpa ?? ''}
                  onChange={e => setEducationForm({ ...educationForm, gpa: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input type="text" className="form-input" value={educationForm.program || ''}
                  onChange={e => setEducationForm({ ...educationForm, program: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditEducationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateEducation} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editPreferencesModal && (
        <div className="modal-overlay" onClick={() => setEditPreferencesModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Preferences</h3>
              <button className="modal-close" onClick={() => setEditPreferencesModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={preferencesForm.email_notifications ?? false}
                    onChange={e => setPreferencesForm({ ...preferencesForm, email_notifications: e.target.checked })} />
                  Email Notifications
                </label>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={preferencesForm.sms_notifications ?? false}
                    onChange={e => setPreferencesForm({ ...preferencesForm, sms_notifications: e.target.checked })} />
                  SMS Notifications
                </label>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={preferencesForm.marketing_consent ?? false}
                    onChange={e => setPreferencesForm({ ...preferencesForm, marketing_consent: e.target.checked })} />
                  Marketing Communications
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditPreferencesModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdatePreferences} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}