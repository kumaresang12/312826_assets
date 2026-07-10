import React, { useState, useEffect } from 'react'
import { get_profile, update_profile, get_photo_upload_url, confirm_photo_upload, get_profile_completion } from '../api-client'
import type { ProfileResponse, ProfileUpdateRequest, CompletionResponse } from '../types'
import { EDUCATION_LEVEL_OPTIONS, LEARNING_OBJECTIVE_OPTIONS, LANGUAGE_OPTIONS } from '../types'

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [completion, setCompletion] = useState<CompletionResponse | null>(null);
  const [form, setForm] = useState<ProfileUpdateRequest>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    personal: true,
    contact: false,
    education: false,
    preferences: false
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    loadProfile();
    loadCompletion();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await get_profile();
      setProfile(data);
      setForm({
        personal_info: data.personal_info,
        contact_info: data.contact_info,
        education: data.education,
        learning_objectives: data.learning_objectives
      });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const loadCompletion = async () => {
    try {
      const data = await get_profile_completion();
      setCompletion(data);
    } catch (err) {
      console.error('Failed to load completion:', err);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      const updated = await update_profile(form);
      setProfile(updated);
      setToast('Profile updated successfully');
      await loadCompletion();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPG and PNG files are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploadingPhoto(true);
    setError('');

    try {
      const urlResponse = await get_photo_upload_url({
        filename: file.name,
        content_type: file.type
      });

      const uploadResponse = await fetch(urlResponse.upload_url, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Upload failed');
      }

      const updated = await confirm_photo_upload({
        upload_id: urlResponse.upload_id
      });

      setProfile(updated);
      setToast('Photo uploaded successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const updatePersonalInfo = (field: string, value: string) => {
    setForm(prev => ({
      ...prev,
      personal_info: {
        ...prev.personal_info,
        [field]: value
      }
    }));
  };

  const updateContactInfo = (field: string, value: string) => {
    setForm(prev => ({
      ...prev,
      contact_info: {
        ...prev.contact_info,
        [field]: value
      }
    }));
  };

  const updateEducation = (field: string, value: string | number) => {
    setForm(prev => ({
      ...prev,
      education: {
        ...prev.education,
        [field]: value
      }
    }));
  };

  const updateLearningObjectives = (objective: string, checked: boolean) => {
    setForm(prev => ({
      ...prev,
      learning_objectives: checked
        ? [...(prev.learning_objectives || []), objective as any]
        : (prev.learning_objectives || []).filter(o => o !== objective)
    }));
  };

  if (!profile) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your personal information and preferences</p>
      </div>

      {error && (
        <div className="toast toast-error mb-4">
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success mb-4">
          {toast}
        </div>
      )}

      {completion && (
        <div className="completion-card">
          <div className="completion-percentage">
            {completion.percentage}%
          </div>
          <div>Profile Completion</div>
          <div className="progress-bar" style={{ marginTop: '1rem' }}>
            <div
              className="progress-fill"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
          {completion.next_steps.length > 0 && (
            <div style={{ marginTop: '1rem', fontSize: '0.875rem', opacity: 0.9 }}>
              Next: {completion.next_steps.join(', ')}
            </div>
          )}
        </div>
      )}

      <div className="card">
        <div className="section-header" onClick={() => toggleSection('photo')}>
          <h3>Profile Photo</h3>
        </div>
        <div className="section-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="avatar" style={{ width: '80px', height: '80px', fontSize: '1.5rem' }}>
              {profile.personal_info.profile_photo_url ? (
                <img
                  src={profile.personal_info.profile_photo_url}
                  alt="Profile"
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                `${profile.personal_info.first_name?.[0] || ''}${profile.personal_info.last_name?.[0] || ''}`
              )}
            </div>
            <div>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
                style={{ marginBottom: '0.5rem' }}
              />
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                JPG or PNG, max 5MB
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-header" onClick={() => toggleSection('personal')}>
          <h3>Personal Information</h3>
          <span>{openSections.personal ? '−' : '+'}</span>
        </div>
        {openSections.personal && (
          <div className="section-content">
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.personal_info?.first_name || ''}
                  onChange={(e) => updatePersonalInfo('first_name', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.personal_info?.last_name || ''}
                  onChange={(e) => updatePersonalInfo('last_name', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.personal_info?.date_of_birth || ''}
                onChange={(e) => updatePersonalInfo('date_of_birth', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                type="text"
                className="form-input"
                value={form.personal_info?.country || ''}
                onChange={(e) => updatePersonalInfo('country', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea
                className="form-textarea"
                value={form.personal_info?.bio || ''}
                onChange={(e) => updatePersonalInfo('bio', e.target.value)}
                maxLength={500}
              />
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-header" onClick={() => toggleSection('contact')}>
          <h3>Contact Information</h3>
          <span>{openSections.contact ? '−' : '+'}</span>
        </div>
        {openSections.contact && (
          <div className="section-content">
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                value={form.contact_info?.phone_number || ''}
                onChange={(e) => updateContactInfo('phone_number', e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-header" onClick={() => toggleSection('education')}>
          <h3>Education</h3>
          <span>{openSections.education ? '−' : '+'}</span>
        </div>
        {openSections.education && (
          <div className="section-content">
            <div className="form-group">
              <label className="form-label">Education Level</label>
              <select
                className="form-select"
                value={form.education?.education_level || ''}
                onChange={(e) => updateEducation('education_level', e.target.value)}
              >
                <option value="">Select education level</option>
                {EDUCATION_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>
                    {level.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Institution</label>
              <input
                type="text"
                className="form-input"
                value={form.education?.institution || ''}
                onChange={(e) => updateEducation('institution', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Field of Study</label>
              <input
                type="text"
                className="form-input"
                value={form.education?.field_of_study || ''}
                onChange={(e) => updateEducation('field_of_study', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Graduation Year</label>
              <input
                type="number"
                className="form-input"
                min="1950"
                max="2030"
                value={form.education?.graduation_year || ''}
                onChange={(e) => updateEducation('graduation_year', Number(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Learning Objectives</label>
              <div className="checkbox-group">
                {LEARNING_OBJECTIVE_OPTIONS.map(objective => (
                  <div key={objective} className="checkbox-item">
                    <input
                      type="checkbox"
                      id={objective}
                      checked={(form.learning_objectives || []).includes(objective)}
                      onChange={(e) => updateLearningObjectives(objective, e.target.checked)}
                    />
                    <label htmlFor={objective}>
                      {objective.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Save Changes'}
        </button>
        <button className="btn btn-secondary" onClick={loadProfile}>
          Cancel
        </button>
      </div>
    </div>
  )
}