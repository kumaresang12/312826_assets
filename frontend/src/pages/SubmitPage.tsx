import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_travel_request, update_travel_request, submit_travel_request, cancel_travel_request, list_destinations, add_destination, update_destination, delete_destination, get_expense_estimate } from '../api-client';
import { PURPOSE_CATEGORY_OPTIONS, HOTEL_TIER_OPTIONS, ROOM_TYPE_OPTIONS } from '../types';
import type { TravelRequestResponse, TravelRequestUpdate, DestinationResponse, DestinationCreate, DestinationUpdate, ExpenseEstimateResponse, Status, ComplianceStatus, PurposeCategory, HotelTier, RoomType } from '../types';
export default function TravelRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<TravelRequestResponse | null>(null);
  const [destinations, setDestinations] = useState<DestinationResponse[]>([]);
  const [expense, setExpense] = useState<ExpenseEstimateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDestModal, setShowDestModal] = useState(false);
  const [editDest, setEditDest] = useState<DestinationResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<TravelRequestUpdate>({});
  const [destForm, setDestForm] = useState<DestinationCreate>({ city: '', country: '', arrival_date: '', departure_date: '', sequence_order: 1 });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [req, dests] = await Promise.all([
        get_travel_request(id),
        list_destinations(id)
      ]);
      setRequest(req);
      setDestinations(dests);
      try {
        const exp = await get_expense_estimate(id);
        setExpense(exp);
      } catch {
        setExpense(null);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleEdit = () => {
    if (!request) return;
    setEditForm({
      purpose_category: request.purpose_category,
      purpose_description: request.purpose_description,
      business_justification: request.business_justification,
      cost_center: request.cost_center,
      hotel_tier: request.hotel_tier,
      location_preference: request.location_preference,
      room_type: request.room_type,
      special_requests: request.special_requests
    });
    setShowEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_travel_request(id, editForm);
      setRequest(updated);
      setShowEditModal(false);
      setToast('Request updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleSubmit = async () => {
    if (!id) return;
    if (!window.confirm('Submit this request for validation and approval?')) return;
    setSaving(true);
    try {
      const updated = await submit_travel_request(id);
      setRequest(updated);
      setToast('Request submitted');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = async () => {
    if (!id) return;
    if (!window.confirm('Cancel this travel request?')) return;
    setSaving(true);
    try {
      const updated = await cancel_travel_request(id);
      setRequest(updated);
      setToast('Request cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openAddDest = () => {
    setEditDest(null);
    setDestForm({ city: '', country: '', arrival_date: '', departure_date: '', sequence_order: destinations.length + 1 });
    setShowDestModal(true);
  };
  const openEditDest = (d: DestinationResponse) => {
    setEditDest(d);
    setDestForm({ city: d.city, country: d.country, arrival_date: d.arrival_date, departure_date: d.departure_date, sequence_order: d.sequence_order, is_international: d.is_international });
    setShowDestModal(true);
  };
  const handleSaveDest = async () => {
    if (!id) return;
    setSaving(true);
    try {
      if (editDest) {
        await update_destination(id, editDest.id, destForm as DestinationUpdate);
        setToast('Destination updated');
      } else {
        await add_destination(id, destForm);
        setToast('Destination added');
      }
      setShowDestModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteDest = async (destId: string) => {
    if (!id) return;
    if (!window.confirm('Remove this destination?')) return;
    try {
      await delete_destination(id, destId);
      setToast('Destination removed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: Status) => {
    const colors: Record<Status, string> = {
      draft: 'pill-gray', pending_validation: 'pill-blue', pending_approval: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', cancelled: 'pill-gray'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const getCompliancePill = (cs: ComplianceStatus | null) => {
    if (!cs) return '-';
    const colors: Record<ComplianceStatus, string> = {
      compliant: 'pill-green', non_compliant: 'pill-red', requires_exception: 'pill-orange'
    };
    return <span className={`pill ${colors[cs]}`}>{cs.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!request) return null;
  const canEdit = request.status === 'draft';
  const canSubmit = request.status === 'draft' && destinations.length > 0;
  const canCancel = ['draft', 'pending_validation', 'pending_approval'].includes(request.status);
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/travel-requests')}>← Back</button>
          <h1 className="page-title">Request {request.request_id}</h1>
          {getStatusPill(request.status)}
        </div>
        <div className="action-buttons">
          {canEdit && <button className="btn btn-secondary" onClick={handleEdit}>Edit</button>}
          {canSubmit && <button className="btn btn-primary" disabled={saving} onClick={handleSubmit}>{saving ? 'Submitting...' : 'Submit'}</button>}
          {canCancel && <button className="btn btn-danger" disabled={saving} onClick={handleCancel}>Cancel</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="section-title">Request Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{request.employee_name}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{request.department}</div></div>
          <div className="detail-item"><div className="detail-label">Travel Grade</div><div className="detail-value">{request.travel_grade}</div></div>
          <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{request.purpose_category.replace(/_/g, ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Cost Center</div><div className="detail-value">{request.cost_center}</div></div>
          <div className="detail-item"><div className="detail-label">Compliance</div><div className="detail-value">{getCompliancePill(request.compliance_status)}</div></div>
          <div className="detail-item"><div className="detail-label">Departure Date</div><div className="detail-value">{request.departure_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Return Date</div><div className="detail-value">{request.return_date || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Business Days</div><div className="detail-value">{request.business_days ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Hotel Tier</div><div className="detail-value">{request.hotel_tier || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Room Type</div><div className="detail-value">{request.room_type || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Cost</div><div className="detail-value">{request.estimated_total_cost ? `$${request.estimated_total_cost.toLocaleString()}` : '-'}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Purpose Description</div><div className="detail-value">{request.purpose_description}</div></div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Business Justification</div><div className="detail-value">{request.business_justification}</div></div>
        {request.special_requests && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Special Requests</div><div className="detail-value">{request.special_requests}</div></div>}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Destinations ({destinations.length})</h3>
          {canEdit && <button className="btn btn-sm btn-primary" onClick={openAddDest}>+ Add Destination</button>}
        </div>
        {destinations.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <p>No destinations added yet</p>
            {canEdit && <button className="btn btn-primary btn-sm" style={{ marginTop: '0.5rem' }} onClick={openAddDest}>Add First Destination</button>}
          </div>
        ) : (
          destinations.sort((a, b) => a.sequence_order - b.sequence_order).map(d => (
            <div key={d.id} className="destination-card">
              <div className="destination-order">{d.sequence_order}</div>
              <div className="destination-content">
                <div className="destination-city">{d.city}, {d.country} {d.is_international ? <span className="badge badge-blue">International</span> : <span className="badge badge-gray">Domestic</span>}</div>
                <div className="destination-dates">{d.arrival_date} → {d.departure_date} · {d.nights} night{d.nights !== 1 ? 's' : ''}</div>
              </div>
              {canEdit && (
                <div className="destination-actions">
                  <button className="btn btn-icon" onClick={() => openEditDest(d)}>✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDeleteDest(d.id)}>🗑️</button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
      {expense && (
        <div className="expense-card">
          <h3 className="section-title">Expense Estimate</h3>
          <div className="expense-total">Total: ${expense.total_estimate.toLocaleString()}</div>
          <div className={`budget-indicator budget-${expense.budget_status}`}>
            Budget utilization: {expense.budget_utilization_percent.toFixed(1)}% · ${expense.budget_remaining.toLocaleString()} remaining
          </div>
          <div className="expense-breakdown" style={{ marginTop: '1rem' }}>
            {[
              { label: 'Airfare', value: expense.airfare_estimate, pct: expense.airfare_percentage },
              { label: 'Accommodation', value: expense.accommodation_estimate, pct: expense.accommodation_percentage },
              { label: 'Ground Transport', value: expense.ground_transport_estimate, pct: expense.ground_transport_percentage },
              { label: 'Meals', value: expense.meals_per_diem_estimate, pct: expense.meals_percentage },
              { label: 'Incidentals', value: expense.incidentals_estimate, pct: expense.incidentals_percentage }
            ].map(item => (
              <div key={item.label} className="expense-row">
                <span style={{ width: '120px' }}>{item.label}</span>
                <div className="expense-bar-container"><div className="expense-bar" style={{ width: `${item.pct}%` }} /></div>
                <span style={{ width: '100px', textAlign: 'right' }}>${item.value.toLocaleString()}</span>
                <span style={{ width: '50px', textAlign: 'right', color: 'var(--color-text-secondary)' }}>{item.pct.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Request</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Purpose Category</label>
                <select className="form-input" value={editForm.purpose_category} onChange={e => setEditForm(f => ({ ...f, purpose_category: e.target.value as PurposeCategory }))}>
                  {PURPOSE_CATEGORY_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose Description</label>
                <input className="form-input" type="text" maxLength={500} value={editForm.purpose_description || ''} onChange={e => setEditForm(f => ({ ...f, purpose_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Business Justification</label>
                <textarea className="form-input" maxLength={2000} value={editForm.business_justification || ''} onChange={e => setEditForm(f => ({ ...f, business_justification: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Cost Center</label>
                <input className="form-input" type="text" maxLength={20} value={editForm.cost_center || ''} onChange={e => setEditForm(f => ({ ...f, cost_center: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Hotel Tier</label>
                  <select className="form-input" value={editForm.hotel_tier || ''} onChange={e => setEditForm(f => ({ ...f, hotel_tier: (e.target.value || null) as HotelTier | null }))}>
                    <option value="">-- Select --</option>
                    {HOTEL_TIER_OPTIONS.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Room Type</label>
                  <select className="form-input" value={editForm.room_type || ''} onChange={e => setEditForm(f => ({ ...f, room_type: (e.target.value || null) as RoomType | null }))}>
                    <option value="">-- Select --</option>
                    {ROOM_TYPE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Location Preference</label>
                <input className="form-input" type="text" maxLength={200} value={editForm.location_preference || ''} onChange={e => setEditForm(f => ({ ...f, location_preference: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Special Requests</label>
                <textarea className="form-input" maxLength={1000} value={editForm.special_requests || ''} onChange={e => setEditForm(f => ({ ...f, special_requests: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleSaveEdit}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showDestModal && (
        <div className="modal-overlay" onClick={() => setShowDestModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editDest ? 'Edit Destination' : 'Add Destination'}</h2>
              <button className="btn btn-icon" onClick={() => setShowDestModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City <span className="required">*</span></label>
                  <input className="form-input" type="text" maxLength={100} value={destForm.city} onChange={e => setDestForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country <span className="required">*</span></label>
                  <input className="form-input" type="text" maxLength={100} value={destForm.country} onChange={e => setDestForm(f => ({ ...f, country: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Arrival Date <span className="required">*</span></label>
                  <input className="form-input" type="date" value={destForm.arrival_date} onChange={e => setDestForm(f => ({ ...f, arrival_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Departure Date <span className="required">*</span></label>
                  <input className="form-input" type="date" value={destForm.departure_date} onChange={e => setDestForm(f => ({ ...f, departure_date: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order <span className="required">*</span></label>
                <input className="form-input" type="number" min={1} max={10} value={destForm.sequence_order} onChange={e => setDestForm(f => ({ ...f, sequence_order: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDestModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !destForm.city || !destForm.country || !destForm.arrival_date || !destForm.departure_date} onClick={handleSaveDest}>
                {saving ? 'Saving...' : editDest ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}