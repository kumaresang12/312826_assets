import { useState } from 'react';
import { check_out_guest } from '../api-client';

interface CheckOutPageProps {
  bookingId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function CheckOutPage({ bookingId, onSuccess, onCancel }: CheckOutPageProps) {
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await check_out_guest(bookingId, notes || undefined);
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
          <h2 className="modal-title">Check Out Guest</h2>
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
              placeholder="Any additional notes for check-out..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-warning" disabled={loading}>
              {loading ? 'Processing...' : 'Check Out'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}