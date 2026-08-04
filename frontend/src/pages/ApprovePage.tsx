import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { ApprovalResponse, ApprovalActionRequest } from '../types';
import { get_pending_approvals, approve_expense } from '../api-client';

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [approval, setApproval] = useState<ApprovalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (id) {
      loadApproval();
    }
  }, [id]);

  const loadApproval = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_pending_approvals();
      const found = data.approvals.find(a => a.id === id);
      if (found) {
        setApproval(found);
      } else {
        setError('Approval not found');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setProcessing(true);
    try {
      const request: ApprovalActionRequest = { comment };
      await approve_expense(id, request);
      navigate('/approvals');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading approval...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!approval) {
    return <div className="error-message">Approval not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Expense</h1>
        <p className="page-subtitle">Review expense details and provide approval</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Expense Details</h2>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <div>{approval.expense.description}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Amount</label>
          <div>${approval.expense.amount.toFixed(2)}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <div>{new Date(approval.expense.expense_date).toLocaleDateString()}</div>
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <div>{approval.expense.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
        </div>

        {approval.expense.merchant && (
          <div className="form-group">
            <label className="form-label">Merchant</label>
            <div>{approval.expense.merchant}</div>
          </div>
        )}

        {approval.expense.project_name && (
          <div className="form-group">
            <label className="form-label">Project</label>
            <div>{approval.expense.project_name}</div>
          </div>
        )}

        {approval.expense.notes && (
          <div className="form-group">
            <label className="form-label">Notes</label>
            <div>{approval.expense.notes}</div>
          </div>
        )}

        <form onSubmit={handleApprove}>
          <div className="form-group">
            <label className="form-label">Approval Comment (Optional)</label>
            <textarea
              className="form-textarea"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add any comments about this approval..."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Back
            </button>
            <button
              type="submit"
              className="btn btn-success"
              disabled={processing}
            >
              {processing ? 'Approving...' : 'Approve Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}