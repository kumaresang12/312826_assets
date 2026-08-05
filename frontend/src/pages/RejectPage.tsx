import React, { useState } from 'react';
import { reject_expense } from '../api-client';
import type { ExpenseResponse } from '../types';

interface RejectPageProps {
  expense: ExpenseResponse;
  onRejected: (expense: ExpenseResponse) => void;
  onCancel: () => void;
}

export default function RejectPage({ expense, onRejected, onCancel }: RejectPageProps) {
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.length < 10) {
      setError('Rejection reason must be at least 10 characters');
      return;
    }
    
    setRejecting(true);
    setError(null);
    try {
      const updated = await reject_expense(expense.id, { 
        reason, 
        comment: comment || undefined 
      });
      onRejected(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRejecting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Reject Expense</h2>
          <button className="close-btn" onClick={onCancel}>×</button>
        </div>
        
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleReject}>
          <div className="form-group">
            <p><strong>Employee:</strong> {expense.employee_name}</p>
            <p><strong>Description:</strong> {expense.description}</p>
            <p><strong>Amount:</strong> ${expense.amount}</p>
            <p><strong>Category:</strong> {expense.category}</p>
            <p><strong>Date:</strong> {new Date(expense.date).toLocaleDateString()}</p>
          </div>

          <div className="form-group">
            <label className="form-label">Rejection Reason *</label>
            <textarea 
              className="form-textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={10}
              maxLength={500}
              placeholder="Please provide a clear reason for rejecting this expense..."
              required
            />
            <small style={{ color: 'var(--gray-500)' }}>
              {reason.length}/500 characters (minimum 10 required)
            </small>
          </div>

          <div className="form-group">
            <label className="form-label">Additional Comments</label>
            <textarea 
              className="form-textarea"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              placeholder="Any additional comments..."
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-error"
              disabled={rejecting || reason.length < 10}
            >
              {rejecting ? 'Rejecting...' : 'Reject Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}