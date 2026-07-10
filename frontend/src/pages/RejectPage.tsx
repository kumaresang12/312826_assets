import { useState } from 'react'
import { reject_registration } from '../api-client'
import type { RejectRequest } from '../types'

export default function RejectPage() {
  const [registrationId, setRegistrationId] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleReject = async () => {
    if (!registrationId.trim()) {
      setToast('Please enter a registration ID');
      return;
    }

    if (!reason.trim()) {
      setToast('Please provide a reason for rejection');
      return;
    }

    try {
      setLoading(true);
      const request: RejectRequest = {
        reason: reason.trim(),
        notes: notes.trim() || undefined
      };
      await reject_registration(registrationId.trim(), request);
      setToast('Registration rejected successfully');
      setRegistrationId('');
      setReason('');
      setNotes('');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Registration</h1>
        <p className="page-description">Reject a pending registration</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rejection Form</h2>
        </div>
        <div className="card-content">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Registration ID *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter registration ID"
                value={registrationId}
                onChange={(e) => setRegistrationId(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Reason for Rejection *</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Provide a clear reason for rejection..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Additional Notes (Optional)</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Add any additional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
              />
            </div>
            <div className="form-group">
              <button
                className="btn btn-error"
                onClick={handleReject}
                disabled={loading || !registrationId.trim() || !reason.trim()}
              >
                {loading ? 'Rejecting...' : 'Reject Registration'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}