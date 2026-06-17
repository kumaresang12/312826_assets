import { useState, useEffect } from 'react';
import { get_profile, update_profile } from '../api-client';
import type { ProfileResponse, ProfileUpdateRequest } from '../types';
const TIMEZONE_OPTIONS = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Singapore'];
export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<ProfileUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await get_profile();
      setProfile(data);
      setForm({ first_name: data.first_name, last_name: data.last_name, department: data.department || '', phone: data.phone || '', bio: data.bio || '', timezone: data.timezone, avatar_url: data.avatar_url || '' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProfile();
  }, []);
  const handleSave = async () => {
    setSubmitting(true);
    try {
      await update_profile(form);
      showToast('Profile updated successfully', 'success');
      loadProfile();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading profile...</div>;
  }
  if (error || !profile) {
    return <div className="empty-state"><p>Error: {error || 'Profile not found'}</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
      </div>
      <div className="card" style={{ padding: '1.5rem', maxWidth: '600px' }}>
        <div className="detail-header" style={{ marginBottom: '1.5rem' }}>
          <div className="avatar detail-avatar">
            {form.avatar_url ? <img src={form.avatar_url} alt={profile.full_name} /> : getInitials(profile.full_name)}
          </div>
          <div className="detail-info">
            <h1>{profile.full_name}</h1>
            <p>{profile.email}</p>
            <span className={`pill pill-${profile.role}`}>{profile.role}</span>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">First Name <span className="required">*</span></label>
          <input type="text" className="form-input" value={form.first_name || ''} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Last Name <span className="required">*</span></label>
          <input type="text" className="form-input" value={form.last_name || ''} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <input type="text" className="form-input" value={form.department || ''} onChange={(e) => setForm({ ...form, department: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Phone</label>
          <input type="text" className="form-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Bio</label>
          <textarea className="form-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell us about yourself..." />
        </div>
        <div className="form-group">
          <label className="form-label">Timezone</label>
          <select className="form-select" value={form.timezone || 'UTC'} onChange={(e) => setForm({ ...form, timezone: e.target.value })}>
            {TIMEZONE_OPTIONS.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Avatar URL</label>
          <input type="text" className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://example.com/avatar.jpg" />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={submitting}>{submitting ? 'Saving...' : 'Save Profile'}</button>
        </div>
      </div>
    </div>
  );
}