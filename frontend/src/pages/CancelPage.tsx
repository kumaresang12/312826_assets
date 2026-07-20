import { useState } from 'react';
import { cancel_booking } from '../api-client';

interface CancelPageProps {
  bookingId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function CancelPage({ bookingId, onSuccess, onCancel }: CancelPageProps) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a reason for cancellation');
      return;
    }
    try {
      setLoading(true);
      await cancel_booking(bookingId, reason);
      onSuccess();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Cancel Booking</h2>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Reason for Cancellation *</label>
            <textarea 
              className="textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please provide a reason for cancelling this booking..."
              required
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={loading}>
              {loading ? 'Processing...' : 'Cancel Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}