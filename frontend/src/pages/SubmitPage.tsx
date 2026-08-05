import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_travel_request, submit_travel_request, cancel_travel_request, update_travel_request, list_activity_logs, list_employees } from '../api-client';
import type { TravelRequestResponse, TravelRequestUpdate, ActivityLogResponse, EmployeeResponse, FlightPreference } from '../types';
import { FLIGHT_PREFERENCE_OPTIONS } from '../types';
const formatDate = (d: string) => { const dt = new Date(d); return `${String(dt.getMonth()+1).padStart(2,'0')}/${String(dt.getDate()).padStart(2,'0')}/${dt.getFullYear()}`; };
const formatDateTime = (d: string) => { const dt = new Date(d); return `${formatDate(d)} ${dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`; };
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (s: string) => {
  if (s === 'DRAFT') return 'status-pill status-draft';
  if (s.startsWith('PENDING')) return 'status-pill status-pending';
  if (s === 'APPROVED') return 'status-pill status-approved';
  if (s === 'REJECTED') return 'status-pill status-rejected';
  if (s === 'CANCELLED') return 'status-pill status-cancelled';
  return 'status-pill';
};
const getFlightClass = (p: string) => {
  if (p === 'ECONOMY') return 'status-pill flight-economy';
  if (p === 'PREMIUM_ECONOMY') return 'status-pill flight-premium';
  if (p === 'BUSINESS') return 'status-pill flight-business';
  return 'status-pill';
};
export default function TravelRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<TravelRequestResponse | null>(null);
  const [logs, setLogs] = useState<ActivityLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [form, setForm] = useState<TravelRequestUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [req, logsRes, empRes] = await Promise.all([
          get_travel_request(id),
          list_activity_logs({ travel_request_id: id, page_size: 50 }),
          list_employees({ page_size: 100 })
        ]);
        setRequest(req);
        setLogs(logsRes.items);
        setEmployees(empRes.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSubmit = async () => {
    if (!id || !request) return;
    setActionPending('submit');
    try {
      const updated = await submit_travel_request(id);
      setRequest(updated);
      const logsRes = await list_activity_logs({ travel_request_id: id, page_size: 50 });
      setLogs(logsRes.items);
      setToast('Request submitted for approval');
    } catch (e) { setToast((e as Error).message); }
    finally { setActionPending(null); }
  };
  const handleCancel = async () => {
    if (!id || !request || !window.confirm('Are you sure you want to cancel this request?')) return;
    setActionPending('cancel');
    try {
      const updated = await cancel_travel_request(id);
      setRequest(updated);
      const logsRes = await list_activity_logs({ travel_request_id: id, page_size: 50 });
      setLogs(logsRes.items);
      setToast('Request cancelled');
    } catch (e) { setToast((e as Error).message); }
    finally { setActionPending(null); }
  };
  const openEdit = () => {
    if (!request) return;
    setForm({
      departure_date: request.departure_date,
      return_date: request.return_date,
      origin_city: request.origin_city,
      origin_state: request.origin_state,
      destination_city: request.destination_city,
      destination_state: request.destination_state,
      business_purpose: request.business_purpose,
      cost_center: request.cost_center,
      project_code: request.project_code,
      estimated_flight_cost: request.estimated_flight_cost,
      estimated_hotel_cost: request.estimated_hotel_cost,
      estimated_car_cost: request.estimated_car_cost,
      flight_preference: request.flight_preference,
      hotel_required: request.hotel_required,
      car_required: request.car_required
    });
    setShowEdit(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_travel_request(id, form);
      setRequest(updated);
      setShowEdit(false);
      setToast('Request updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!request) return <div className="empty-state"><div className="empty-icon">❓</div><p>Request not found</p></div>;
  const canEdit = request.status === 'DRAFT' || request.status === 'REJECTED';
  const canSubmit = request.status === 'DRAFT';
  const canCancel = request.status !== 'CANCELLED' && request.status !== 'APPROVED';
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{request.request_number}</h1>
          <p className="detail-subtitle">{request.employee_name} • {request.department}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canEdit && <button className="btn btn-secondary" onClick={openEdit}>Edit</button>}
          {canSubmit && <button className="btn btn-primary" disabled={actionPending === 'submit'} onClick={handleSubmit}>{actionPending === 'submit' ? 'Submitting...' : 'Submit for Approval'}</button>}
          {canCancel && <button className="btn btn-danger" disabled={actionPending === 'cancel'} onClick={handleCancel}>{actionPending === 'cancel' ? 'Cancelling...' : 'Cancel Request'}</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className={getStatusClass(request.status)}>{request.status.replace(/_/g, ' ')}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Departure</span>
            <span className="detail-value">{formatDate(request.departure_date)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Return</span>
            <span className="detail-value">{formatDate(request.return_date)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Origin</span>
            <span className="detail-value">{request.origin_city}, {request.origin_state}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Destination</span>
            <span className="detail-value">{request.destination_city}, {request.destination_state}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Flight Preference</span>
            <span className={getFlightClass(request.flight_preference)}>{request.flight_preference.replace(/_/g, ' ')}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Est. Flight</span>
            <span className="detail-value currency">{formatCurrency(request.estimated_flight_cost)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Est. Hotel</span>
            <span className="detail-value currency">{formatCurrency(request.estimated_hotel_cost)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Est. Car</span>
            <span className="detail-value currency">{formatCurrency(request.estimated_car_cost || 0)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Total Estimate</span>
            <span className="detail-value currency" style={{ fontWeight: 600, color: 'var(--primary)' }}>{formatCurrency(request.estimated_total)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Cost Center</span>
            <span className="detail-value">{request.cost_center}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Project Code</span>
            <span className="detail-value">{request.project_code || '—'}</span>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 3' }}>
            <span className="detail-label">Business Purpose</span>
            <span className="detail-value">{request.business_purpose}</span>
          </div>
          {request.policy_violations.length > 0 && (
            <div className="detail-item" style={{ gridColumn: 'span 3' }}>
              <span className="detail-label">Policy Violations</span>
              <span className="detail-value" style={{ color: 'var(--danger)' }}>{request.policy_violations.join(', ')}</span>
            </div>
          )}
          {request.rejection_reason && (
            <div className="detail-item" style={{ gridColumn: 'span 3' }}>
              <span className="detail-label">Rejection Reason</span>
              <span className="detail-value" style={{ color: 'var(--danger)' }}>{request.rejection_reason}</span>
            </div>
          )}
        </div>
        <div className="timeline">
          <h3 className="timeline-title">Activity Timeline</h3>
          {logs.length === 0 ? (
            <p style={{ color: 'var(--gray-500)' }}>No activity yet.</p>
          ) : (
            logs.map(log => (
              <div key={log.id} className="timeline-item">
                <div className="timeline-content">
                  <div className="timeline-action">{log.action_type.replace(/_/g, ' ')}</div>
                  <div className="timeline-desc">{log.description}</div>
                  <div className="timeline-meta">{log.performer_name} • {formatDateTime(log.created_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Request</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Departure Date</label>
                  <input type="date" className="form-input" value={form.departure_date || ''} onChange={e => setForm(f => ({ ...f, departure_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Return Date</label>
                  <input type="date" className="form-input" value={form.return_date || ''} onChange={e => setForm(f => ({ ...f, return_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Origin City</label>
                  <input type="text" className="form-input" value={form.origin_city || ''} onChange={e => setForm(f => ({ ...f, origin_city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Origin State</label>
                  <input type="text" className="form-input" maxLength={2} value={form.origin_state || ''} onChange={e => setForm(f => ({ ...f, origin_state: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination City</label>
                  <input type="text" className="form-input" value={form.destination_city || ''} onChange={e => setForm(f => ({ ...f, destination_city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination State</label>
                  <input type="text" className="form-input" maxLength={2} value={form.destination_state || ''} onChange={e => setForm(f => ({ ...f, destination_state: e.target.value.toUpperCase() }))} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Business Purpose</label>
                  <textarea className="form-textarea" value={form.business_purpose || ''} onChange={e => setForm(f => ({ ...f, business_purpose: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost Center</label>
                  <input type="text" className="form-input" value={form.cost_center || ''} onChange={e => setForm(f => ({ ...f, cost_center: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project Code</label>
                  <input type="text" className="form-input" value={form.project_code || ''} onChange={e => setForm(f => ({ ...f, project_code: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Flight Cost</label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_flight_cost || 0} onChange={e => setForm(f => ({ ...f, estimated_flight_cost: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Hotel Cost</label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_hotel_cost || 0} onChange={e => setForm(f => ({ ...f, estimated_hotel_cost: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Car Cost</label>
                  <input type="number" className="form-input" min="0" step="0.01" value={form.estimated_car_cost || 0} onChange={e => setForm(f => ({ ...f, estimated_car_cost: Number(e.target.value) || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Flight Preference</label>
                  <select className="form-select" value={form.flight_preference || ''} onChange={e => setForm(f => ({ ...f, flight_preference: e.target.value as FlightPreference }))}>
                    {FLIGHT_PREFERENCE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.hotel_required ?? true} onChange={e => setForm(f => ({ ...f, hotel_required: e.target.checked }))} />
                    Hotel Required
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.car_required ?? false} onChange={e => setForm(f => ({ ...f, car_required: e.target.checked }))} />
                    Car Required
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleEditSubmit}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}