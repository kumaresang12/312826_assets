import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_ratings, create_rating, list_trips } from '../api-client';
import type { RatingResponse, RatingCreate, RatingListParams, TripResponse } from '../types';
export default function RatingsPage() {
  const [ratings, setRatings] = useState<RatingResponse[]>([]);
  const [trips, setTrips] = useState<TripResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RatingListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<RatingCreate>({ trip_id: '', score: 5 });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: RatingListParams = {}) => {
    setLoading(true);
    try {
      const [rRes, tRes] = await Promise.all([list_ratings(p), list_trips({ status: 'completed' })]);
      setRatings(rRes.items);
      setTrips(tRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setForm({ trip_id: trips[0]?.id || '', score: 5 }); setShowModal(true); };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await create_rating(form);
      showToast('Rating created');
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<RatingResponse>[] = [
    { key: 'trip_number', header: 'Trip #' },
    { key: 'driver_name', header: 'Driver' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'score', header: 'Score', render: v => <span className="stars">{'★'.repeat(Number(v))}{'☆'.repeat(5 - Number(v))}</span> },
    { key: 'comment', header: 'Comment', render: v => v || '-' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ratings</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Rating</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Min Score</label>
          <select className="filter-select" value={filters.min_score || ''} onChange={e => setFilters({ ...filters, min_score: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Any</option>
            {[1, 2, 3, 4, 5].map(s => <option key={s} value={s}>{s}+ Stars</option>)}
          </select>
        </div>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {!loading && !error && ratings.length === 0 && <div className="empty-state"><div className="empty-state-title">No ratings found</div><button className="btn btn-primary" onClick={openCreate}>Add first rating</button></div>}
      {!loading && !error && ratings.length > 0 && <DataTable data={ratings} columns={columns} />}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Rating</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Trip</label>
                <select className="form-select" value={form.trip_id} onChange={e => setForm({ ...form, trip_id: e.target.value })}>
                  {trips.map(t => <option key={t.id} value={t.id}>{t.trip_number} - {t.customer_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Score</label>
                <select className="form-select" value={form.score} onChange={e => setForm({ ...form, score: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map(s => <option key={s} value={s}>{s} Star{s > 1 ? 's' : ''}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comment</label>
                <textarea className="form-textarea" value={form.comment || ''} onChange={e => setForm({ ...form, comment: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}