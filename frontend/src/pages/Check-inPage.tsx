import { useState } from 'react';
import { check_in_guest } from '../api-client';

interface CheckInPageProps {
  bookingId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function CheckInPage({ bookingId, onSuccess, onCancel }: CheckInPageProps) {
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await check_in_guest(bookingId, notes || undefined);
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
          <h2 className="modal-title">Check In Guest</h2>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea 
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional notes for check-in..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={loading}>
              {loading ? 'Processing...' : 'Check In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}