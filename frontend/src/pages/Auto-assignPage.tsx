import { useState } from 'react';
import { auto_assign_booking } from '../api-client';
import type { TripResponse } from '../types';
export default function AutoAssignPage() {
  const [bookingId, setBookingId] = useState('');
  const [result, setResult] = useState<TripResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleAssign = async () => {
    if (!bookingId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const trip = await auto_assign_booking(bookingId);
      setResult(trip);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Auto-Assign Booking</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label required">Booking ID</label>
          <input className="form-input" value={bookingId} onChange={e => setBookingId(e.target.value)} placeholder="Booking UUID" />
        </div>
        <button className="btn btn-primary" onClick={handleAssign} disabled={loading || !bookingId}>{loading ? 'Assigning...' : 'Auto-Assign'}</button>
        {error && <div style={{ color: 'var(--danger)', marginTop: '1rem' }}>{error}</div>}
        {result && (
          <div style={{ marginTop: '1.5rem' }}>
            <h3>Trip Created</h3>
            <div><strong>Trip #:</strong> {result.trip_number}</div>
            <div><strong>Driver:</strong> {result.driver_name}</div>
            <div><strong>Status:</strong> <span className={`pill pill-${result.status}`}>{result.status}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}