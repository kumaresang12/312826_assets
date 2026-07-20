import { useState } from 'react';
import { refund_payment } from '../api-client';

interface RefundPageProps {
  paymentId: string;
  maxAmount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function RefundPage({ paymentId, maxAmount, onSuccess, onCancel }: RefundPageProps) {
  const [amount, setAmount] = useState(maxAmount);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a reason for the refund');
      return;
    }
    if (amount <= 0 || amount > maxAmount) {
      setError(`Amount must be between $0.01 and $${maxAmount.toFixed(2)}`);
      return;
    }
    try {
      setLoading(true);
      await refund_payment(paymentId, amount, reason);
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
          <h2 className="modal-title">Process Refund</h2>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Refund Amount *</label>
            <input 
              type="number"
              className="input"
              min="0.01"
              max={maxAmount}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              required
            />
            <small>Maximum refund: ${maxAmount.toFixed(2)}</small>
          </div>
          <div className="form-group">
            <label>Reason for Refund *</label>
            <textarea 
              className="textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please provide a reason for this refund..."
              required
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={loading}>
              {loading ? 'Processing...' : 'Process Refund'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}