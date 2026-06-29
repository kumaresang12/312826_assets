import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_registration,
  update_registration,
  delete_registration,
  verify_registration,
  reject_registration
} from '../api-client';
import type { RegistrationResponse, RegistrationUpdate } from '../types';

export default function RegistrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [registration, setRegistration] = useState<RegistrationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<RegistrationUpdate>({ name: '', phone: '', date_of_birth: '' });
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRegistration = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_registration(id);
      setRegistration(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistration();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEdit = () => {
    if (!registration) return;
    setEditForm({
      name: registration.name,
      phone: registration.phone,
      date_of_birth: registration.date_of_birth
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_registration(id, editForm);
      setToast({ type: 'success', message: 'Registration updated successfully' });
      setEditModalOpen(false);
      loadRegistration();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to verify this registration?')) return;
    setSubmitting(true);
    try {
      await verify_registration(id);
      setToast({ type: 'success', message: 'Registration verified successfully' });
      loadRegistration();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !rejectReason.trim()) return;
    setSubmitting(true);
    try {
      await reject_registration(id, { reason: rejectReason });
      setToast({ type: 'success', message: 'Registration rejected' });
      setRejectModalOpen(false);
      setRejectReason('');
      loadRegistration();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to permanently delete this registration? This action cannot be undone.')) return;
    setSubmitting(true);
    try {
      await delete_registration(id);
      setToast({ type: 'success', message: 'Registration deleted' });
      navigate('/registrations');
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();
  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString();

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <div className="loading-spinner" style={{ width: '32px', height: '32px' }}></div>
        <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Loading...</p>
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="card">
        <div className="card-body" style={{ color: 'var(--color-danger)' }}>
          {error || 'Registration not found'}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registration Details</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{registration.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{registration.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{registration.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{formatDate(registration.date_of_birth)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${registration.status}`}>{registration.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Consent Given</div>
              <div className="detail-value">{registration.consent_given ? 'Yes' : 'No'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDateTime(registration.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{formatDateTime(registration.updated_at)}</div>
            </div>
            {registration.rejection_reason && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Rejection Reason</div>
                <div className="detail-value" style={{ color: 'var(--color-danger)' }}>
                  {registration.rejection_reason}
                </div>
              </div>
            )}
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/registrations')}>
              ← Back
            </button>
            <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
              Edit
            </button>
            {registration.status === 'pending' && (
              <>
                <button className="btn btn-success" onClick={handleVerify} disabled={submitting}>
                  {submitting ? 'Processing...' : 'Verify'}
                </button>
                <button className="btn btn-danger" onClick={() => setRejectModalOpen(true)} disabled={submitting}>
                  Reject
                </button>
              </>
            )}
            <button className="btn btn-danger" onClick={handleDelete} disabled={submitting}>
              Delete
            </button>
          </div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Registration</h2>
              <button className="btn-icon" onClick={() => setEditModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email (read-only)</label>
                  <input type="email" className="form-input" value={registration.email} disabled />
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    required
                    minLength={2}
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                    required
                    minLength={10}
                    maxLength={15}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth || ''}
                    onChange={e => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {rejectModalOpen && (
        <div className="modal-overlay" onClick={() => setRejectModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Registration</h2>
              <button className="btn-icon" onClick={() => setRejectModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Reason for Rejection *</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    required
                    maxLength={500}
                    placeholder="Please provide a reason for rejection..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setRejectModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={submitting || !rejectReason.trim()}>
                  {submitting ? 'Rejecting...' : 'Reject Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}