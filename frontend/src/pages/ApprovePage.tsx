import { useState } from 'react'
import { approve_registration } from '../api-client'
import type { ApproveRequest } from '../types'

export default function ApprovePage() {
  const [registrationId, setRegistrationId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleApprove = async () => {
    if (!registrationId.trim()) {
      setToast('Please enter a registration ID');
      return;
    }

    try {
      setLoading(true);
      const request: ApproveRequest = { notes: notes.trim() || undefined };
      await approve_registration(registrationId.trim(), request);
      setToast('Registration approved successfully');
      setRegistrationId('');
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
        <h1 className="page-title">Approve Registration</h1>
        <p className="page-description">Approve a pending registration</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Approval Form</h2>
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
              <label className="form-label">Notes (Optional)</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Add any approval notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
              />
            </div>
            <div className="form-group">
              <button
                className="btn btn-success"
                onClick={handleApprove}
                disabled={loading || !registrationId.trim()}
              >
                {loading ? 'Approving...' : 'Approve Registration'}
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