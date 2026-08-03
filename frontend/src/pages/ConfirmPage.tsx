import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_reservation, confirm_reservation, release_reservation } from '../api-client';
import type { ReservationResponse } from '../types';
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = { SOFT: 'status-yellow', HARD: 'status-green', RELEASED: 'status-gray', EXPIRED: 'status-red' };
  return map[status] || 'status-gray';
};
export default function ReservationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reservation, setReservation] = useState<ReservationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_reservation(id);
        setReservation(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleConfirm = async () => {
    if (!reservation) return;
    setActionPending(true);
    try {
      const updated = await confirm_reservation(reservation.id);
      setReservation(updated);
      setToast('Reservation confirmed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };
  const handleRelease = async () => {
    if (!reservation || !window.confirm('Release this reservation?')) return;
    setActionPending(true);
    try {
      await release_reservation(reservation.id);
      setToast('Reservation released');
      navigate('/reservations');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!reservation) return <div className="card">Reservation not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/reservations')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">Reservation Details</h1>
        </div>
        <div className="detail-actions">
          {reservation.status === 'SOFT' && (
            <button className="btn btn-primary" onClick={handleConfirm} disabled={actionPending}>
              {actionPending ? 'Processing...' : 'Confirm Reservation'}
            </button>
          )}
          {['SOFT', 'HARD'].includes(reservation.status) && (
            <button className="btn btn-danger" onClick={handleRelease} disabled={actionPending}>
              {actionPending ? 'Processing...' : 'Release Reservation'}
            </button>
          )}
        </div>
      </div>
      <div className="card detail-section">
        <div className="section-title">Reservation Information</div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">ID</div>
            <div className="detail-value">{reservation.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`status-pill ${getStatusClass(reservation.status)}`}>{reservation.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Order ID</div>
            <div className="detail-value">{reservation.order_id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">SKU</div>
            <div className="detail-value">{reservation.sku}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Quantity</div>
            <div className="detail-value">{reservation.quantity}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Expires At</div>
            <div className="detail-value">{reservation.expires_at ? new Date(reservation.expires_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(reservation.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(reservation.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}