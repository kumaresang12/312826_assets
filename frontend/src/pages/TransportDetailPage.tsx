import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_transport, update_transport, assign_driver_to_transport, reassign_transport, cancel_transport, list_drivers } from '../api-client';
import type { TransportDetailResponse, UpdateTransportRequest, DriverResponse, AssignDriverRequest, ReassignTransportRequest, CancelTransportRequest } from '../types';
import { TRANSPORT_PRIORITY_OPTIONS } from '../types';
export default function TransportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [transport, setTransport] = useState<TransportDetailResponse | null>(null);
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateTransportRequest>({});
  const [assignForm, setAssignForm] = useState<AssignDriverRequest>({ driver_id: '', force_assign: false });
  const [reassignForm, setReassignForm] = useState<ReassignTransportRequest>({ driver_id: '', reason: '', force_assign: false });
  const [cancelForm, setCancelForm] = useState<CancelTransportRequest>({ reason: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_transport(id);
      setTransport(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDrivers = async () => {
    try {
      const res = await list_drivers({ page_size: 100 });
      setDrivers(res.items || []);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(); loadDrivers(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!transport) return;
    setEditForm({ customer_name: transport.customer_name, customer_phone: transport.customer_phone, pickup_address: transport.pickup_address, dropoff_address: transport.dropoff_address, scheduled_time: transport.scheduled_time?.slice(0, 16), priority: transport.priority, notes: transport.notes || undefined });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await update_transport(id, editForm);
      setToast('Transport updated');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await assign_driver_to_transport(id, assignForm);
      setToast('Driver assigned');
      setShowAssignModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await reassign_transport(id, reassignForm);
      setToast('Transport reassigned');
      setShowReassignModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await cancel_transport(id, cancelForm);
      setToast('Transport cancelled');
      setShowCancelModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!transport) return <div className="empty-state">Transport not found</div>;
  const canAssign = transport.status === 'pending';
  const canReassign = transport.status === 'assigned' || transport.status === 'in_progress';
  const canCancel = transport.status !== 'cancelled' && transport.status !== 'completed';
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/transports')}>← Back</button>
          <h1 className="page-title">Transport {transport.transport_number}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          {canAssign && <button className="btn btn-primary" onClick={() => { setAssignForm({ driver_id: '', force_assign: false }); setShowAssignModal(true); }}>Assign Driver</button>}
          {canReassign && <button className="btn btn-secondary" onClick={() => { setReassignForm({ driver_id: '', reason: '', force_assign: false }); setShowReassignModal(true); }}>Reassign</button>}
          {canCancel && <button className="btn btn-danger" onClick={() => { setCancelForm({ reason: '' }); setShowCancelModal(true); }}>Cancel</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Transport Number</div><div className="detail-value">{transport.transport_number}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${transport.status}`}>{transport.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill pill-${transport.priority}`}>{transport.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Scheduled Time</div><div className="detail-value">{transport.scheduled_time ? new Date(transport.scheduled_time).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Customer Name</div><div className="detail-value">{transport.customer_name}</div></div>
          <div className="detail-item"><div className="detail-label">Customer Phone</div><div className="detail-value">{transport.customer_phone}</div></div>
          <div className="detail-item"><div className="detail-label">Pickup Address</div><div className="detail-value">{transport.pickup_address}</div></div>
          <div className="detail-item"><div className="detail-label">Dropoff Address</div><div className="detail-value">{transport.dropoff_address}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned Driver</div><div className="detail-value">{transport.assigned_driver ? `${transport.assigned_driver.first_name} ${transport.assigned_driver.last_name}` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned At</div><div className="detail-value">{transport.assigned_at ? new Date(transport.assigned_at).toLocaleString() : '-'}</div></div>
        </div>
        {transport.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{transport.notes}</div>
          </div>
        )}
        <h3 className="section-title">Assignment History</h3>
        {transport.assignment_history && transport.assignment_history.length > 0 ? (
          <div>
            {transport.assignment_history.map(h => (
              <div key={h.id} className="history-item">
                <div className="history-header">
                  <span className="history-action">{h.action}</span>
                  <span className="history-date">{h.created_at ? new Date(h.created_at).toLocaleString() : ''}</span>
                </div>
                <div className="history-detail">
                  By: {h.performed_by_name}
                  {h.previous_driver_name && ` | From: ${h.previous_driver_name}`}
                  {h.new_driver_name && ` | To: ${h.new_driver_name}`}
                  {h.reason && ` | Reason: ${h.reason}`}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No assignment history</div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Transport</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Customer Name</label><input type="text" className="form-input" value={editForm.customer_name || ''} onChange={e => setEditForm({ ...editForm, customer_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Customer Phone</label><input type="text" className="form-input" value={editForm.customer_phone || ''} onChange={e => setEditForm({ ...editForm, customer_phone: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Pickup Address</label><input type="text" className="form-input" value={editForm.pickup_address || ''} onChange={e => setEditForm({ ...editForm, pickup_address: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Dropoff Address</label><input type="text" className="form-input" value={editForm.dropoff_address || ''} onChange={e => setEditForm({ ...editForm, dropoff_address: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Scheduled Time</label><input type="datetime-local" className="form-input" value={editForm.scheduled_time || ''} onChange={e => setEditForm({ ...editForm, scheduled_time: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as any })}>{TRANSPORT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Driver</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Select Driver</label><select className="form-select" value={assignForm.driver_id} onChange={e => setAssignForm({ ...assignForm, driver_id: e.target.value })} required><option value="">Select driver...</option>{drivers.filter(d => d.status === 'available').map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name} - {d.vehicle_plate}</option>)}</select></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={assignForm.force_assign} onChange={e => setAssignForm({ ...assignForm, force_assign: e.target.checked })} />Force assign</label></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showReassignModal && (
        <div className="modal-overlay" onClick={() => setShowReassignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reassign Transport</h2>
              <button className="modal-close" onClick={() => setShowReassignModal(false)}>×</button>
            </div>
            <form onSubmit={handleReassignSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Select New Driver</label><select className="form-select" value={reassignForm.driver_id} onChange={e => setReassignForm({ ...reassignForm, driver_id: e.target.value })} required><option value="">Select driver...</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name} - {d.vehicle_plate}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-textarea" value={reassignForm.reason || ''} onChange={e => setReassignForm({ ...reassignForm, reason: e.target.value })} required /></div>
                <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={reassignForm.force_assign} onChange={e => setReassignForm({ ...reassignForm, force_assign: e.target.checked })} />Force assign</label></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReassignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Reassign</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Cancel Transport</h2>
              <button className="modal-close" onClick={() => setShowCancelModal(false)}>×</button>
            </div>
            <form onSubmit={handleCancelSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Reason for cancellation</label><textarea className="form-textarea" value={cancelForm.reason} onChange={e => setCancelForm({ reason: e.target.value })} required /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCancelModal(false)}>Back</button>
                <button type="submit" className="btn btn-danger">Cancel Transport</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}