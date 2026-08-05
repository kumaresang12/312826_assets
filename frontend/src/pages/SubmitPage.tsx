import React, { useState } from 'react';
import { submit_expense } from '../api-client';
import type { ExpenseResponse } from '../types';

interface SubmitPageProps {
  expense: ExpenseResponse;
  onSubmitted: (expense: ExpenseResponse) => void;
  onCancel: () => void;
}

export default function SubmitPage({ expense, onSubmitted, onCancel }: SubmitPageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await submit_expense(expense.id);
      onSubmitted(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Submit Expense</h2>
          <button className="close-btn" onClick={onCancel}>×</button>
        </div>
        
        {error && <div className="error">{error}</div>}
        
        <div className="form-group">
          <p>Are you sure you want to submit this expense for approval?</p>
          <p><strong>Expense:</strong> {expense.description}</p>
          <p><strong>Amount:</strong> ${expense.amount}</p>
          <p><strong>Category:</strong> {expense.category}</p>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </div>
      </div>
    </div>
  );
}