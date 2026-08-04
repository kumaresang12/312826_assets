import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { ExpenseResponse } from '../types';
import { get_expense, submit_expense } from '../api-client';

export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [expense, setExpense] = useState<ExpenseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadExpense();
    }
  }, [id]);

  const loadExpense = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_expense(id);
      setExpense(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_expense(id);
      navigate('/expenses');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading expense...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!expense) {
    return <div className="error-message">Expense not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submit Expense</h1>
        <p className="page-subtitle">Review and submit expense for approval</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Expense Details</h2>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <div>{expense.description}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Amount</label>
          <div>${expense.amount.toFixed(2)}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <div>{new Date(expense.expense_date).toLocaleDateString()}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <div>{expense.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
        </div>

        {expense.merchant && (
          <div className="form-group">
            <label className="form-label">Merchant</label>
            <div>{expense.merchant}</div>
          </div>
        )}

        {expense.project_name && (
          <div className="form-group">
            <label className="form-label">Project</label>
            <div>{expense.project_name}</div>
          </div>
        )}

        {expense.notes && (
          <div className="form-group">
            <label className="form-label">Notes</label>
            <div>{expense.notes}</div>
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={submitting || expense.status !== 'draft'}
          >
            {submitting ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </div>
      </div>
    </div>
  );
}