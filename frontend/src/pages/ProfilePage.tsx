import { useState, useEffect } from 'react'
import { get_profile, update_profile } from '../api-client'
import type { UserProfile, UpdateProfileRequest } from '../types'

function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<UpdateProfileRequest>({});

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await get_profile();
        setProfile(data);
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone,
          address: data.address || '',
          date_of_birth: data.date_of_birth || ''
        });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updatedProfile = await update_profile(form);
      setProfile(updatedProfile);
      setToast('Profile updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Loading profile...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Profile Settings</h1>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile Settings</h1>
        <p className="page-subtitle">Manage your personal information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Personal Information</h2>
        </div>
        <div className="card-body">
          {profile && (
            <>
              <div style={{ marginBottom: '24px', padding: '16px', background: 'var(--background)', borderRadius: 'var(--radius)' }}>
                <div><strong>Email:</strong> {profile.email}</div>
                <div><strong>Member Since:</strong> {new Date(profile.created_at).toLocaleDateString()}</div>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input 
                      className="form-input" 
                      value={form.first_name || ''} 
                      onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input 
                      className="form-input" 
                      value={form.last_name || ''} 
                      onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input 
                      type="tel"
                      className="form-input" 
                      value={form.phone || ''} 
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input 
                      type="date"
                      className="form-input" 
                      value={form.date_of_birth || ''} 
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address</label>
                    <input 
                      className="form-input" 
                      value={form.address || ''} 
                      onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                      placeholder="Your home address"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                  <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ProfilePage;