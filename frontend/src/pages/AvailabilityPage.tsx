import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_doctor, get_doctor_availability } from '../api-client';
import type { DoctorResponse, AvailabilitySlot } from '../types';
export default function AvailabilityPage() {
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<DoctorResponse | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState(() => new Date().toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  useEffect(() => {
    if (!doctorId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [docData, availData] = await Promise.all([
          get_doctor(doctorId),
          get_doctor_availability(doctorId, dateFrom, dateTo)
        ]);
        setDoctor(docData);
        setSlots(availData.slots);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [doctorId, dateFrom, dateTo]);
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading availability...</div>;
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>;
  }
  if (!doctor) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">Availability: {doctor.name}</h1>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input className="input input-sm" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input className="input input-sm" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Available Slots</h3>
        {slots.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <div className="empty-state-title">No slots available</div>
          </div>
        ) : (
          <div className="availability-grid">
            {slots.map((slot, idx) => (
              <div key={idx} className={`slot ${slot.is_available ? 'available' : 'unavailable'}`}>
                <div className="slot-date">{slot.date}</div>
                <div className="slot-time">{slot.start_time} - {slot.end_time}</div>
                <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>{slot.is_available ? '✓ Available' : '✗ Booked'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}