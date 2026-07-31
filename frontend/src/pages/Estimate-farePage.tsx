import { useState } from 'react';
import { estimate_booking_fare } from '../api-client';
import type { FareEstimate } from '../types';
export default function EstimateFarePage() {
  const [bookingId, setBookingId] = useState('');
  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleEstimate = async () => {
    if (!bookingId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await estimate_booking_fare(bookingId);
      setEstimate(data);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Fare Estimate</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label required">Booking ID</label>
          <input className="form-input" value={bookingId} onChange={e => setBookingId(e.target.value)} placeholder="Enter booking UUID" />
        </div>
        <button className="btn btn-primary" onClick={handleEstimate} disabled={loading || !bookingId}>{loading ? 'Calculating...' : 'Get Estimate'}</button>
        {error && <div style={{ color: 'var(--danger)', marginTop: '1rem' }}>{error}</div>}
        {estimate && (
          <div style={{ marginTop: '1.5rem' }}>
            <div style={{ marginBottom: '0.5rem' }}><strong>Estimated Fare:</strong> ${estimate.estimated_fare.toFixed(2)}</div>
            <div style={{ marginBottom: '0.5rem' }}><strong>Distance:</strong> {estimate.distance_km.toFixed(2)} km</div>
            <div><strong>Duration:</strong> {estimate.estimated_duration_minutes} min</div>
          </div>
        )}
      </div>
    </div>
  );
}