import React, { useState, useEffect } from 'react';
import { get_my_profile, create_my_profile, update_my_profile } from '../api-client';
import type { ProfileResponse, ProfileCreateRequest, ProfileUpdateRequest } from '../types';
import { YEAR_LEVEL_OPTIONS } from '../types';

export default function MePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ProfileCreateRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    program: '',
    year_level: '1',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const profileData = await get_my_profile();
      setProfile(profileData);
      setForm({
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        date_of_birth: profileData.date_of_birth || '',
        phone: profileData.phone || '',
        address: profileData.address || '',
        emergency_contact_name: profileData.emergency_contact_name || '',
        emergency_contact_phone: profileData.emergency_contact_phone || '',
        program: profileData.program,
        year_level: profileData.year_level,
        student_id: profileData.student_id || '',
      });
    } catch (err) {
      if ((err as Error).message.includes('404')) {
        setProfile(null);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (profile) {
        const updateData: ProfileUpdateRequest = { ...form };
        const updatedProfile = await update_my_profile(updateData);
        setProfile(updatedProfile);
        setToast('Profile updated successfully');
      } else {
        const newProfile = await create_my_profile(form);
        setProfile(newProfile);
        setToast('Profile created successfully');
      }
      setIsEditing(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        {profile && !isEditing && (
          <button className="btn btn-primary" onClick={() => setIsEditing(true)}>
            Edit Profile
          </button>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          {profile ? 'Profile Information' : 'Create Your Profile'}
        </div>
        <div className="card-body">
          {!profile || isEditing ? (
            <form onSubmit={handleSubmit}>
              <div className="form">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.first_name}
                      onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.last_name}
                      onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.phone || ''}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.student_id || ''}
                      onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-input"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.emergency_contact_name || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.emergency_contact_phone || ''}
                      onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Program *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.program}
                      onChange={(e) => setForm({ ...form, program: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Year Level *</label>
                    <select
                      className="form-select"
                      value={form.year_level}
                      onChange={(e) => setForm({ ...form, year_level: e.target.value as any })}
                      required
                    >
                      {YEAR_LEVEL_OPTIONS.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn btn-primary">
                    {profile ? 'Update Profile' : 'Create Profile'}
                  </button>
                  {profile && isEditing && (
                    <button type="button" className="btn btn-secondary" onClick={() => setIsEditing(false)}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </form>
          ) : (
            <div className="form">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <div>{profile.first_name} {profile.last_name}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Student ID</label>
                  <div>{profile.student_id || 'Not set'}</div>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <div>{profile.program}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Year Level</label>
                  <div>{profile.year_level}</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <div>{profile.date_of_birth || 'Not set'}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <div>{profile.phone || 'Not set'}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <div>{profile.address || 'Not set'}</div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Emergency Contact</label>
                  <div>{profile.emergency_contact_name || 'Not set'}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Phone</label>
                  <div>{profile.emergency_contact_phone || 'Not set'}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}