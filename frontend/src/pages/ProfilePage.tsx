import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_user_profile, update_user_profile } from '../api-client';
import { ENROLLMENT_STATUS_OPTIONS, PRIVACY_SETTING_OPTIONS } from '../types';
import type { UserProfile, UpdateProfileRequest } from '../types';

export default function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<UpdateProfileRequest>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id;

  useEffect(() => {
    if (!userId) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, [userId, navigate]);

  const loadProfile = async () => {
    try {
      const data = await get_user_profile(userId);
      setProfile(data);
      setForm({
        phone: data.phone,
        date_of_birth: data.date_of_birth,
        pronouns: data.pronouns,
        program: data.program,
        major: data.major,
        graduation_date: data.graduation_date,
        enrollment_status: data.enrollment_status,
        profile_photo_url: data.profile_photo_url,
        privacy_setting: data.privacy_setting,
        bio: data.bio
      });
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_user_profile(userId, form);
      setProfile(updated);
      setToast('Profile updated successfully!');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (!profile) {
    return <div className="empty-state">Profile not found</div>;
  }

  const completeness = Object.values(form).filter(v => v && v !== '').length / Object.keys(form).length * 100;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Profile Information</h2>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${completeness}%` }}></div>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
            Profile {Math.round(completeness)}% complete
          </p>
        </div>

        {profile.profile_photo_url && (
          <img src={profile.profile_photo_url} alt="Profile" className="profile-photo" />
        )}

        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="tel"
                className="form-input"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                maxLength={20}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth || ''}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Pronouns</label>
              <input
                type="text"
                className="form-input"
                value={form.pronouns || ''}
                onChange={(e) => setForm({ ...form, pronouns: e.target.value })}
                maxLength={50}
                placeholder="e.g. he/him, she/her, they/them"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Program</label>
              <input
                type="text"
                className="form-input"
                value={form.program || ''}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Major</label>
              <input
                type="text"
                className="form-input"
                value={form.major || ''}
                onChange={(e) => setForm({ ...form, major: e.target.value })}
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Graduation Date</label>
              <input
                type="date"
                className="form-input"
                value={form.graduation_date || ''}
                onChange={(e) => setForm({ ...form, graduation_date: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Enrollment Status</label>
              <select
                className="form-select"
                value={form.enrollment_status || ''}
                onChange={(e) => setForm({ ...form, enrollment_status: e.target.value as any })}
              >
                <option value="">Select status</option>
                {ENROLLMENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Privacy Setting</label>
              <select
                className="form-select"
                value={form.privacy_setting || 'instructors_only'}
                onChange={(e) => setForm({ ...form, privacy_setting: e.target.value as any })}
              >
                {PRIVACY_SETTING_OPTIONS.map(setting => (
                  <option key={setting} value={setting}>
                    {setting.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea
              className="form-textarea"
              value={form.bio || ''}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              maxLength={500}
              placeholder="Tell us about yourself..."
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}