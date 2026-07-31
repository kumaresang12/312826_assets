import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_trips, list_drivers, update_trip_status, reassign_trip, upload_proof_of_delivery } from '../api-client';
import type { TripResponse, TripListParams, DriverResponse } from '../types';
import { TRIP_STATUS_OPTIONS, TRIP_UPDATE_STATUS_OPTIONS, DRIVER_STATUS_OPTIONS } from '../types';
export default function TripsPage() {
  const [trips, setTrips] = useState<TripResponse[]>([]);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TripListParams>({});
  const [statusModal, setStatusModal] = useState<TripResponse | null>(null);
  const [statusForm, setStatusForm] = useState({ status: '', notes: '' });
  const [reassignModal, setReassignModal] = useState<TripResponse | null>(null);
  const [reassignForm, setReassignForm] = useState({ driver_id: '', reason: '' });
  const [proofModal, setProofModal] = useState<TripResponse | null>(null);
  const [proofForm, setProofForm] = useState({ signature_url: '', photo_url: '', recipient_name: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: TripListParams = {}) => {
    setLoading(true);
    try {
      const [tRes, dRes] = await Promise.all([list_trips(p), list_drivers({ status: 'available' })]);
      setTrips(tRes.items);
      setDrivers(dRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openStatusModal = (t: TripResponse) => { setStatusModal(t); setStatusForm({ status: '', notes: '' }); };
  const openReassignModal = (t: TripResponse) => { setReassignModal(t); setReassignForm({ driver_id: drivers[0]?.id || '', reason: '' }); };
  const openProofModal = (t: TripResponse) => { setProofModal(t); setProofForm({ signature_url: '', photo_url: '', recipient_name: '', notes: '' }); };
  const handleStatusUpdate = async () => {
    if (!statusModal || !statusForm.status) return;
    setSubmitting(true);
    try {
      await update_trip_status(statusModal.id, statusForm);
      showToast('Status updated');
      setStatusModal(null);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleReassign = async () => {
    if (!reassignModal || !reassignForm.driver_id || !reassignForm.reason) return;
    setSubmitting(true);
    try {
      await reassign_trip(reassignModal.id, reassignForm);
      showToast('Trip reassigned');
      setReassignModal(null);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleProofUpload = async () => {
    if (!proofModal || !proofForm.signature_url) return;
    setSubmitting(true);
    try {
      await upload_proof_of_delivery(proofModal.id, proofForm);
      showToast('Proof uploaded');
      setProofModal(null);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<TripResponse>[] = [
    { key: 'trip_number', header: 'Trip #' },
    { key: 'booking_number', header: 'Booking #' },
    { key: 'driver_name', header: 'Driver' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'scheduled_pickup_time', header: 'Pickup Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_at', header: 'Assigned', render: v => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openStatusModal(row); }} title="Update Status">📝</button>
        {row.status !== 'completed' && row.status !== 'cancelled' && <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openReassignModal(row); }} title="Reassign">🔄</button>}
        {row.status === 'arrived_dropoff' && <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openProofModal(row); }} title="Upload Proof">📸</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Trips</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {TRIP_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Driver</label>
          <select className="filter-select" value={filters.driver_id || ''} onChange={e => setFilters({ ...filters, driver_id: e.target.value || undefined })}>
            <option value="">All</option>
            {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {!loading && !error && trips.length === 0 && <div className="empty-state"><div className="empty-state-title">No trips found</div></div>}
      {!loading && !error && trips.length > 0 && <DataTable data={trips} columns={columns} />}
      {statusModal && (
        <div className="modal-overlay" onClick={() => setStatusModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Trip Status</h2>
              <button className="icon-btn" onClick={() => setStatusModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">New Status</label>
                <select className="form-select" value={statusForm.status} onChange={e => setStatusForm({ ...statusForm, status: e.target.value })}>
                  <option value="">Select status</option>
                  {TRIP_UPDATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={statusForm.notes} onChange={e => setStatusForm({ ...statusForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setStatusModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStatusUpdate} disabled={submitting || !statusForm.status}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {reassignModal && (
        <div className="modal-overlay" onClick={() => setReassignModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reassign Trip</h2>
              <button className="icon-btn" onClick={() => setReassignModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">New Driver</label>
                <select className="form-select" value={reassignForm.driver_id} onChange={e => setReassignForm({ ...reassignForm, driver_id: e.target.value })}>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={reassignForm.reason} onChange={e => setReassignForm({ ...reassignForm, reason: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setReassignModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleReassign} disabled={submitting || !reassignForm.reason}>{submitting ? 'Saving...' : 'Reassign'}</button>
            </div>
          </div>
        </div>
      )}
      {proofModal && (
        <div className="modal-overlay" onClick={() => setProofModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Proof of Delivery</h2>
              <button className="icon-btn" onClick={() => setProofModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Signature URL</label>
                <input className="form-input" value={proofForm.signature_url} onChange={e => setProofForm({ ...proofForm, signature_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Photo URL</label>
                <input className="form-input" value={proofForm.photo_url} onChange={e => setProofForm({ ...proofForm, photo_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Recipient Name</label>
                <input className="form-input" value={proofForm.recipient_name} onChange={e => setProofForm({ ...proofForm, recipient_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={proofForm.notes} onChange={e => setProofForm({ ...proofForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setProofModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleProofUpload} disabled={submitting || !proofForm.signature_url}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}