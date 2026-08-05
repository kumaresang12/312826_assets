import React, { useState } from 'react';
import { approve_expense } from '../api-client';
import type { ExpenseResponse } from '../types';

interface ApprovePageProps {
  expense: ExpenseResponse;
  onApproved: (expense: ExpenseResponse) => void;
  onCancel: () => void;
}

export default function ApprovePage({ expense, onApproved, onCancel }: ApprovePageProps) {
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setApproving(true);
    setError(null);
    try {
      const updated = await approve_expense(expense.id, { comment: comment || undefined });
      onApproved(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Approve Expense</h2>
          <button className="close-btn" onClick={onCancel}>×</button>
        </div>
        
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleApprove}>
          <div className="form-group">
            <p><strong>Employee:</strong> {expense.employee_name}</p>
            <p><strong>Description:</strong> {expense.description}</p>
            <p><strong>Amount:</strong> ${expense.amount}</p>
            <p><strong>Category:</strong> {expense.category}</p>
            <p><strong>Date:</strong> {new Date(expense.date).toLocaleDateString()}</p>
            {expense.business_purpose && (
              <p><strong>Business Purpose:</strong> {expense.business_purpose}</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Approval Comment (Optional)</label>
            <textarea 
              className="form-textarea"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              placeholder="Add any comments about the approval..."
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-success"
              disabled={approving}
            >
              {approving ? 'Approving...' : 'Approve Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}