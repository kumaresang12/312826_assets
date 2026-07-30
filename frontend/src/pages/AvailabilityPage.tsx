import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_provider_availability, get_provider } from '../api-client';
import type { ProviderAvailabilityResponse, ProviderResponse } from '../types';
export default function AvailabilityPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<ProviderResponse | null>(null);
  const [availability, setAvailability] = useState<ProviderAvailabilityResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextWeek);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const loadProvider = async () => {
      try {
        const p = await get_provider(id);
        setProvider(p);
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    };
    loadProvider();
  }, [id]);
  const loadAvailability = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await get_provider_availability(id, startDate, endDate);
      setAvailability(res);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id && startDate && endDate) {
      loadAvailability();
    }
  }, [id, startDate, endDate]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Provider Availability</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/providers')}>← Back to Providers</button>
      </div>
      {provider && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h2>{provider.first_name} {provider.last_name}</h2>
          <p><span className={`pill pill-${provider.specialty}`}>{provider.specialty.replace('_', ' ')}</span></p>
        </div>
      )}
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Start Date</label>
            <input className="input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">End Date</label>
            <input className="input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={loadAvailability} disabled={loading}>{loading ? 'Loading...' : 'Check'}</button>
        </div>
        {loading ? (
          <div className="loading">Loading availability...</div>
        ) : availability && availability.slots.length > 0 ? (
          <div className="availability-slots">
            {availability.slots.map((slot, idx) => (
              <div key={idx} className={`slot-item ${slot.is_available ? 'slot-available' : 'slot-unavailable'}`}>
                <div>
                  <strong>{slot.date}</strong>
                  <span style={{ marginLeft: '1rem' }}>{slot.start_time} - {slot.end_time}</span>
                </div>
                <span className={`pill ${slot.is_available ? 'pill-completed' : 'pill-cancelled'}`}>
                  {slot.is_available ? 'Available' : 'Booked'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📅</div>
            <p>No availability data. Select a date range and click Check.</p>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}