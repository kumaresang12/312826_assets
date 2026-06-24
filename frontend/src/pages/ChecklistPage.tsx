import { useState, useEffect } from 'react';
import { get_current_profile, update_current_profile } from '../api-client';
import type { UserProfileResponse, UpdateProfileRequest } from '../types';
export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [form, setForm] = useState<UpdateProfileRequest>({ full_name: '', phone: null });
  const [originalForm, setOriginalForm] = useState<UpdateProfileRequest>({ full_name: '', phone: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [errors, setErrors] = useState<{ full_name?: string }>({});
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await get_current_profile();
        setProfile(data);
        const formData = { full_name: data.full_name, phone: data.phone };
        setForm(formData);
        setOriginalForm(formData);
      } catch (e) {
        setError((e as Error).message);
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
  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!form.full_name?.trim()) newErrors.full_name = 'Full name is required';
    else if (form.full_name.length < 2) newErrors.full_name = 'Must be at least 2 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const updated = await update_current_profile(form);
      setProfile(updated);
      setOriginalForm({ full_name: updated.full_name, phone: updated.phone });
      setToast({ message: 'Profile updated successfully!', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    setForm(originalForm);
    setErrors({});
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value || null }));
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };
  const hasChanges = form.full_name !== originalForm.full_name || form.phone !== originalForm.phone;
  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="profile-header">
            <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%' }}></div>
            <div style={{ flex: 1 }}>
              <div className="skeleton skeleton-title" style={{ width: '200px' }}></div>
              <div className="skeleton skeleton-text" style={{ width: '150px' }}></div>
            </div>
          </div>
          <div style={{ display: 'grid', gap: '20px', marginTop: '32px' }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i}>
                <div className="skeleton skeleton-text" style={{ width: '100px', marginBottom: '8px' }}></div>
                <div className="skeleton" style={{ height: '44px' }}></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="message-box error">{error}</div>;
  }
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  return (
    <div className="card">
      <div className="card-body">
        <div className="profile-header">
          <div className="avatar">{profile ? getInitials(profile.full_name) : '?'}</div>
          <div className="profile-info">
            <h2>{profile?.full_name}</h2>
            <p>{profile?.email}</p>
            <div className={`verified-badge ${profile?.email_verified ? 'verified' : 'unverified'}`} style={{ marginTop: '8px' }}>
              {profile?.email_verified ? '✓ Email Verified' : '⚠ Email Not Verified'}
            </div>
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Personal Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" name="full_name" className={`form-input ${errors.full_name ? 'error' : ''}`} value={form.full_name || ''} onChange={handleChange} />
              {errors.full_name && <div className="form-error">{errors.full_name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="tel" name="phone" className="form-input" value={form.phone || ''} onChange={handleChange} placeholder="+1 234 567 8900" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="form-input" value={profile?.email || ''} disabled style={{ background: 'var(--color-bg)', cursor: 'not-allowed' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Student ID</label>
              <input type="text" className="form-input" value={profile?.student_id || ''} disabled style={{ background: 'var(--color-bg)', cursor: 'not-allowed' }} />
            </div>
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Account Statistics</h3>
          <div className="form-row">
            <div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Onboarding Progress</div>
              <div style={{ fontWeight: 600 }}>{profile?.onboarding_progress || 0}%</div>
              <div className="progress-bar-container" style={{ marginTop: '8px' }}>
                <div className="progress-bar" style={{ width: `${profile?.onboarding_progress || 0}%` }}></div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Onboarding Status</div>
              <div className={`pill ${profile?.onboarding_completed ? 'pill-success' : 'pill-warning'}`}>
                {profile?.onboarding_completed ? 'Completed' : 'In Progress'}
              </div>
            </div>
          </div>
          <div className="form-row" style={{ marginTop: '16px' }}>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Member Since</div>
              <div>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}</div>
            </div>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '4px' }}>Last Updated</div>
              <div>{profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString() : '-'}</div>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-secondary" onClick={handleCancel} disabled={!hasChanges || saving}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!hasChanges || saving} style={{ width: 'auto' }}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}