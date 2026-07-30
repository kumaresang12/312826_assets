import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student_profile, update_student_profile, delete_student_profile } from '../api-client';
import type { StudentProfileResponse, StudentProfileUpdate } from '../types';
export default function ProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StudentProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<StudentProfileUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadProfile = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_student_profile(id);
      setProfile(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProfile();
  }, [id]);
  const openEditModal = () => {
    if (!profile) return;
    setEditForm({
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      date_of_birth: profile.date_of_birth,
      street_address: profile.street_address,
      city: profile.city,
      state_province: profile.state_province,
      postal_code: profile.postal_code,
    });
    setEditModalOpen(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student_profile(id, editForm);
      setProfile(updated);
      setEditModalOpen(false);
      setToast({ message: 'Profile updated successfully', type: 'success' });
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this profile?')) return;
    try {
      await delete_student_profile(id);
      setToast({ message: 'Profile deleted successfully', type: 'success' });
      setTimeout(() => navigate('/admin'), 500);
    } catch (err) {
      setToast({ message: (err as Error).message, type: 'error' });
    }
  };
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  if (loading) {
    return <div className="loading">Loading...</div>;
  }
  if (error) {
    return (
      <div className="card">
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius)' }}>
          {error}
        </div>
        <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => navigate('/admin')}>
          Back to Admin
        </button>
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="card">
        <div className="empty-state">Profile not found.</div>
        <button className="btn btn-secondary" style={{ marginTop: '1rem' }} onClick={() => navigate('/admin')}>
          Back to Admin
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{profile.full_name}</h3>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span className="detail-value">{profile.email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{profile.phone}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Date of Birth</span>
            <span className="detail-value">{formatDate(profile.date_of_birth)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Street Address</span>
            <span className="detail-value">{profile.street_address}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">City</span>
            <span className="detail-value">{profile.city}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">State/Province</span>
            <span className="detail-value">{profile.state_province}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Postal Code</span>
            <span className="detail-value">{profile.postal_code}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Submitted At</span>
            <span className="detail-value">{formatDateTime(profile.submitted_at)}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/admin')}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Full Name<span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.full_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email<span className="required">*</span></label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone<span className="required">*</span></label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth<span className="required">*</span></label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Street Address<span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.street_address || ''}
                      onChange={(e) => setEditForm({ ...editForm, street_address: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City<span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.city || ''}
                      onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State/Province<span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.state_province || ''}
                      onChange={(e) => setEditForm({ ...editForm, state_province: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Postal Code<span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.postal_code || ''}
                      onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}