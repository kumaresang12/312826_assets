import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_borrowing, renew_borrowing } from '../api-client';
import type { BorrowingResponse } from '../types';
export default function BorrowingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [borrowing, setBorrowing] = useState<BorrowingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [renewing, setRenewing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_borrowing(id);
        setBorrowing(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleRenew = async () => {
    if (!id) return;
    setRenewing(true);
    setError(null);
    try {
      const updated = await renew_borrowing(id);
      setBorrowing(updated);
      setToast('Borrowing renewed successfully!');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRenewing(false);
    }
  };
  if (loading) return <div className="loading">Loading borrowing details...</div>;
  if (!borrowing) return <div className="toast toast-error" style={{ position: 'static' }}>Borrowing not found</div>;
  const canRenew = borrowing.status === 'active' && borrowing.renewal_count < 2;
  return (
    <div>
      <h1 className="page-title">Borrowing Details</h1>
      {toast && <div className="toast toast-success">{toast}</div>}
      {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
      <div className="card" style={{ maxWidth: 700 }}>
        <h3 className="section-title">Book Information</h3>
        <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="detail-item">
            <span className="detail-label">Title</span>
            <span className="detail-value">{borrowing.book_title}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Author</span>
            <span className="detail-value">{borrowing.book_author}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">ISBN</span>
            <span className="detail-value">{borrowing.book_isbn}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className="detail-value">
              <span className={`pill ${borrowing.status === 'active' ? 'pill-blue' : borrowing.status === 'overdue' ? 'pill-red' : 'pill-gray'}`}>
                {borrowing.status}
              </span>
            </span>
          </div>
        </div>
        <h3 className="section-title">Borrowing Information</h3>
        <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="detail-item">
            <span className="detail-label">Borrowed On</span>
            <span className="detail-value">{new Date(borrowing.borrowed_at).toLocaleDateString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Due Date</span>
            <span className="detail-value" style={{ color: borrowing.status === 'overdue' ? 'var(--color-danger)' : 'inherit' }}>
              {new Date(borrowing.due_date).toLocaleDateString()}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Returned On</span>
            <span className="detail-value">{borrowing.returned_at ? new Date(borrowing.returned_at).toLocaleDateString() : '-'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Renewals</span>
            <span className="detail-value">{borrowing.renewal_count} / 2</span>
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          {borrowing.status === 'active' && (
            <button
              className="btn btn-primary"
              onClick={handleRenew}
              disabled={!canRenew || renewing}
              title={!canRenew ? 'Maximum renewals reached' : ''}
            >
              {renewing ? 'Renewing...' : 'Renew Borrowing'}
            </button>
          )}
        </div>
        {borrowing.status === 'active' && !canRenew && (
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '1rem' }}>
            Maximum renewals (2) reached for this borrowing.
          </p>
        )}
      </div>
    </div>
  );
}