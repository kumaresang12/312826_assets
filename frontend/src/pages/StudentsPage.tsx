import { useState, useEffect } from 'react';
import { get_student, update_student, upload_profile_picture } from '../api-client';
import type { StudentResponse, StudentUpdateRequest } from '../types';

export default function ProfilePage() {
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [form, setForm] = useState<StudentUpdateRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    personal_info: true,
    academic_info: false,
    address_info: false,
    account_settings: false,
  });

  useEffect(() => {
    const loadStudent = async () => {
      const storedStudent = localStorage.getItem('student');
      if (!storedStudent) {
        setError('Student not found');
        setLoading(false);
        return;
      }

      try {
        const studentData = JSON.parse(storedStudent);
        const currentStudent = await get_student(studentData.id);
        setStudent(currentStudent);
        setForm({
          first_name: currentStudent.first_name,
          last_name: currentStudent.last_name,
          phone: currentStudent.phone,
          date_of_birth: currentStudent.date_of_birth,
          program: currentStudent.program,
          year_of_study: currentStudent.year_of_study,
          gpa: currentStudent.gpa,
          address_line1: currentStudent.address_line1,
          address_line2: currentStudent.address_line2,
          city: currentStudent.city,
          state: currentStudent.state,
          postal_code: currentStudent.postal_code,
          country: currentStudent.country,
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStudent();
  }, []);

  const handleSave = async () => {
    if (!student || !form) return;
    
    setSaving(true);
    setError(null);
    
    try {
      const updated = await update_student(student.id, form);
      setStudent(updated);
      setEditMode(false);
      setToast('Profile updated successfully');
      localStorage.setItem('student', JSON.stringify(updated));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;

    setUploading(true);
    try {
      const response = await upload_profile_picture(student.id, file);
      setStudent({ ...student, profile_picture_url: response.profile_picture_url });
      setToast('Profile picture updated successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getProgressColor = (percentage: number) => {
    if (percentage <= 33) return 'progress-low';
    if (percentage <= 66) return 'progress-medium';
    return 'progress-high';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return 'badge-success';
      case 'inactive':
        return 'badge-gray';
      case 'pending_verification':
        return 'badge-warning';
      default:
        return 'badge-gray';
    }
  };

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (!student || !form) {
    return <div className="error">Failed to load profile</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-description">Manage your personal information and account settings</p>
      </div>

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      {error && (
        <div style={{ marginBottom: '1rem', color: 'var(--error)' }}>
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className="file-upload">
              <img
                src={student.profile_picture_url || `${import.meta.env.BASE_URL || ''}/default-avatar.png`}
                alt="Profile"
                className="avatar avatar-lg"
              />
              <input
                type="file"
                className="file-input"
                accept="image/*"
                onChange={handlePhotoUpload}
                disabled={uploading}
              />
            </div>
            <div>
              <h2 className="card-title">{student.first_name} {student.last_name}</h2>
              <p style={{ color: 'var(--gray-600)' }}>{student.email}</p>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.5rem' }}>
                <span className={`badge ${getStatusBadge(student.status)}`}>
                  {student.status}
                </span>
                {student.email_verified ? (
                  <span className="badge badge-success">Email Verified</span>
                ) : (
                  <span className="badge badge-warning">Email Not Verified</span>
                )}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '0.5rem' }}>
              <small style={{ color: 'var(--gray-600)' }}>Profile Completion</small>
            </div>
            <div className="progress-bar" style={{ width: '200px', marginBottom: '0.5rem' }}>
              <div 
                className={`progress-fill ${getProgressColor(student.profile_completion_percentage)}`}
                style={{ width: `${student.profile_completion_percentage}%` }}
              />
            </div>
            <small style={{ color: 'var(--gray-600)' }}>
              {student.profile_completion_percentage}% complete
            </small>
          </div>
        </div>
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('personal_info')}>
          <span className="collapsible-title">Personal Information</span>
          <span>{openSections.personal_info ? '−' : '+'}</span>
        </div>
        {openSections.personal_info && (
          <div className="collapsible-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name || ''}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name || ''}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth || ''}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('academic_info')}>
          <span className="collapsible-title">Academic Information</span>
          <span>{openSections.academic_info ? '−' : '+'}</span>
        </div>
        {openSections.academic_info && (
          <div className="collapsible-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Student ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={student.student_id}
                  disabled
                />
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.program || ''}
                  onChange={(e) => setForm({ ...form, program: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Year of Study</label>
                <select
                  className="form-select"
                  value={form.year_of_study || ''}
                  onChange={(e) => setForm({ ...form, year_of_study: Number(e.target.value) || null })}
                  disabled={!editMode}
                >
                  <option value="">Select year</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(year => (
                    <option key={year} value={year}>Year {year}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">GPA</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="4"
                  step="0.01"
                  value={form.gpa || ''}
                  onChange={(e) => setForm({ ...form, gpa: Number(e.target.value) || null })}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="collapsible-section">
        <div className="collapsible-header" onClick={() => toggleSection('address_info')}>
          <span className="collapsible-title">Address Information</span>
          <span>{openSections.address_info ? '−' : '+'}</span>
        </div>
        {openSections.address_info && (
          <div className="collapsible-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Address Line 1</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address_line1 || ''}
                  onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Address Line 2</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address_line2 || ''}
                  onChange={(e) => setForm({ ...form, address_line2: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.city || ''}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.state || ''}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.postal_code || ''}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                  disabled={!editMode}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.country || ''}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  disabled={!editMode}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        {editMode ? (
          <>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setEditMode(false)}
              disabled={saving}
            >
              Cancel
            </button>
          </>
        ) : (
          <button
            className="btn btn-primary"
            onClick={() => setEditMode(true)}
          >
            Edit Profile
          </button>
        )}
      </div>
    </div>
  );
}