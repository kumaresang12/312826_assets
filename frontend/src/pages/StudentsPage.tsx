import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_student, update_student, upload_profile_photo } from '../api-client';
import type { StudentResponse, StudentUpdateRequest } from '../types';
export default function ProfilePage() {
  const navigate = useNavigate();
  const studentId = localStorage.getItem('student_id');
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!studentId) {
      navigate('/login');
      return;
    }
    loadStudent();
  }, [studentId, navigate]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadStudent = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const data = await get_student(studentId);
      setStudent(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone,
      manager_email: student.manager_email,
      bio: student.bio,
      start_date: student.start_date
    });
    setEditModal(true);
  };
  const handleSave = async () => {
    if (!studentId) return;
    setSaving(true);
    try {
      const updated = await update_student(studentId, editForm);
      setStudent(updated);
      setEditModal(false);
      setToast({ message: 'Profile updated successfully', type: 'success' });
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };
  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !studentId) return;
    setUploading(true);
    try {
      const result = await upload_profile_photo(studentId, file);
      setStudent(prev => prev ? { ...prev, profile_photo_url: result.profile_photo_url } : prev);
      setToast({ message: 'Photo uploaded successfully', type: 'success' });
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    } finally {
      setUploading(false);
    }
  };
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body text-center">
          <p style={{ color: 'var(--color-danger)' }}>{error}</p>
          <button className="btn btn-secondary mt-1" onClick={loadStudent}>Try Again</button>
        </div>
      </div>
    );
  }
  if (!student) return null;
  const initials = `${student.first_name[0]}${student.last_name[0]}`.toUpperCase();
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Profile</button>
      </div>
      <div className="card">
        <div className="profile-header">
          <div className="avatar-container">
            {student.profile_photo_url ? (
              <img src={student.profile_photo_url} alt="Profile" className="avatar" />
            ) : (
              <div className="avatar-placeholder">{initials}</div>
            )}
            <button className="avatar-upload" onClick={handlePhotoClick} disabled={uploading} title="Upload photo">
              {uploading ? <span className="spinner" style={{ width: '16px', height: '16px' }}></span> : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              )}
            </button>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png" onChange={handlePhotoChange} style={{ display: 'none' }} />
          </div>
          <div className="profile-info">
            <h2>{student.first_name} {student.last_name}</h2>
            <p>{student.email}</p>
            <span className={`pill pill-${student.status}`}>{student.status}</span>
          </div>
        </div>
        <div className="profile-details">
          <div className="detail-item">
            <label>Employee ID</label>
            <span>{student.employee_id}</span>
          </div>
          <div className="detail-item">
            <label>Department</label>
            <span>{student.department}</span>
          </div>
          <div className="detail-item">
            <label>Phone</label>
            <span>{student.phone}</span>
          </div>
          <div className="detail-item">
            <label>Manager Email</label>
            <span>{student.manager_email || '-'}</span>
          </div>
          <div className="detail-item">
            <label>Start Date</label>
            <span>{student.start_date || '-'}</span>
          </div>
          <div className="detail-item">
            <label>Email Verified</label>
            <span>{student.email_verified ? 'Yes' : 'No'}</span>
          </div>
          <div className="detail-item">
            <label>Member Since</label>
            <span>{new Date(student.created_at).toLocaleDateString()}</span>
          </div>
          <div className="detail-item">
            <label>Last Login</label>
            <span>{student.last_login ? new Date(student.last_login).toLocaleString() : '-'}</span>
          </div>
          {student.bio && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <label>Bio</label>
              <span>{student.bio}</span>
            </div>
          )}
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Profile</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(prev => ({ ...prev, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(prev => ({ ...prev, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input type="tel" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(prev => ({ ...prev, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Manager Email</label>
                <input type="email" className="form-input" value={editForm.manager_email || ''} onChange={e => setEditForm(prev => ({ ...prev, manager_email: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm(prev => ({ ...prev, start_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="form-input" rows={3} value={editForm.bio || ''} onChange={e => setEditForm(prev => ({ ...prev, bio: e.target.value || null }))} placeholder="Tell us about yourself..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><span className="spinner"></span> Saving...</> : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </>
  );
}