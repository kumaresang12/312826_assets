import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_payment } from '../api-client'
import type { PaymentResponse } from '../types'

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const data = await get_payment(id);
        setPayment(data);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>Payment not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Payment Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          Payment for Loan #{payment.loan_number}
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Loan Number:</strong> {payment.loan_number}
            </div>
            <div>
              <strong>Amount:</strong> ${payment.amount.toLocaleString()}
            </div>
            <div>
              <strong>Payment Date:</strong> {new Date(payment.payment_date).toLocaleDateString()}
            </div>
            <div>
              <strong>Due Date:</strong> {new Date(payment.due_date).toLocaleDateString()}
            </div>
            <div>
              <strong>Payment Method:</strong> {payment.payment_method.toUpperCase()}
            </div>
            <div>
              <strong>Reference Number:</strong> {payment.reference_number || 'N/A'}
            </div>
            <div>
              <strong>Status:</strong>
              <span className={`status-pill status-${payment.status}`} style={{ marginLeft: '0.5rem' }}>
                {payment.status.toUpperCase()}
              </span>
            </div>
            <div>
              <strong>Principal Amount:</strong> ${payment.principal_amount.toLocaleString()}
            </div>
            <div>
              <strong>Interest Amount:</strong> ${payment.interest_amount.toLocaleString()}
            </div>
            <div>
              <strong>Created:</strong> {new Date(payment.created_at).toLocaleString()}
            </div>
            <div>
              <strong>Processed:</strong> {payment.processed_at ? new Date(payment.processed_at).toLocaleString() : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}