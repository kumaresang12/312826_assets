import { useState, useEffect, useContext } from 'react';
import { get_student_profile, update_student_profile } from '../api-client';
import { AuthContext } from '../App';
import type { StudentProfile, UpdateProfileRequest } from '../types';

export default function ProfilePage() {
  const { setStudent } = useContext(AuthContext);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [form, setForm] = useState<UpdateProfileRequest>({
    first_name: '',
    last_name: '',
    phone: '',
    student_id: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await get_student_profile();
        setProfile(data);
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone || '',
          student_id: data.student_id
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_student_profile({
        ...form,
        phone: form.phone || null
      });
      setProfile(updated);
      setStudent(updated);
      setEditing(false);
      setToast({ type: 'success', message: 'Profile updated successfully' });
    } catch (err) {
      try {
        const errData = JSON.parse((err as Error).message);
        setToast({ type: 'error', message: errData.message || 'Failed to update profile' });
      } catch {
        setToast({ type: 'error', message: (err as Error).message });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setForm({
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone || '',
        student_id: profile.student_id
      });
    }
    setEditing(false);
  };

  if (loading) {
    return <div className="spinner"></div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div className="profile-page">
      <h1>My Profile</h1>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="profile-card">
        <h2>Personal Information</h2>
        {!editing ? (
          <>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="label">Email</span>
                <span className="value">{profile?.email}</span>
              </div>
              <div className="summary-item">
                <span className="label">First Name</span>
                <span className="value">{profile?.first_name}</span>
              </div>
              <div className="summary-item">
                <span className="label">Last Name</span>
                <span className="value">{profile?.last_name}</span>
              </div>
              <div className="summary-item">
                <span className="label">Student ID</span>
                <span className="value">{profile?.student_id}</span>
              </div>
              <div className="summary-item">
                <span className="label">Phone</span>
                <span className="value">{profile?.phone || '—'}</span>
              </div>
              <div className="summary-item">
                <span className="label">Account Status</span>
                <span className={`status-pill status-${profile?.account_status}`}>
                  {profile?.account_status}
                </span>
              </div>
              <div className="summary-item">
                <span className="label">Email Verified</span>
                <span className="value">{profile?.email_verified ? '✓ Yes' : '✗ No'}</span>
              </div>
              <div className="summary-item">
                <span className="label">Member Since</span>
                <span className="value">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '—'}
                </span>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={() => setEditing(true)}>
                Edit Profile
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="form-group">
              <label className="form-label">Email (cannot be changed)</label>
              <input type="email" className="form-input" value={profile?.email || ''} disabled />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  name="first_name"
                  className="form-input"
                  value={form.first_name}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  name="last_name"
                  className="form-input"
                  value={form.last_name}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Student ID *</label>
              <input
                type="text"
                name="student_id"
                className="form-input"
                value={form.student_id}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone (optional)</label>
              <input
                type="tel"
                name="phone"
                className="form-input"
                value={form.phone ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}