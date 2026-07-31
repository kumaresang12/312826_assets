import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_driver, update_driver, update_driver_status } from '../api-client';
import type { DriverResponse, UpdateDriverRequest } from '../types';
import { DRIVER_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';
export default function DriverDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [driver, setDriver] = useState<DriverResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateDriverRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_driver(id);
      setDriver(data);
    } catch (e) {
      setToast((e as Error).message);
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
  const openEditModal = () => {
    if (!driver) return;
    setEditForm({ first_name: driver.first_name, last_name: driver.last_name, phone: driver.phone, vehicle_type: driver.vehicle_type, vehicle_plate: driver.vehicle_plate, current_location: driver.current_location });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await update_driver(id, editForm);
      setToast('Driver updated');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (status: string) => {
    if (!id) return;
    try {
      await update_driver_status(id, { status: status as any });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!driver) return <div className="empty-state">Driver not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/drivers')}>← Back</button>
          <h1 className="page-title">{driver.first_name} {driver.last_name}</h1>
        </div>
        <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{driver.first_name} {driver.last_name}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{driver.phone}</div></div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <select className="filter-select" value={driver.status || ''} onChange={e => handleStatusChange(e.target.value)}>
                {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Vehicle Type</div><div className="detail-value">{driver.vehicle_type}</div></div>
          <div className="detail-item"><div className="detail-label">Vehicle Plate</div><div className="detail-value">{driver.vehicle_plate}</div></div>
          <div className="detail-item"><div className="detail-label">Current Location</div><div className="detail-value">{driver.current_location || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{driver.created_at ? new Date(driver.created_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{driver.updated_at ? new Date(driver.updated_at).toLocaleString() : '-'}</div></div>
        </div>
        {driver.active_transport_id && (
          <div style={{ marginTop: '1rem' }}>
            <button className="btn btn-primary" onClick={() => navigate(`/transports/${driver.active_transport_id}`)}>View Active Transport</button>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Driver</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">First Name</label><input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Phone</label><input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Vehicle Type</label><select className="form-select" value={editForm.vehicle_type || ''} onChange={e => setEditForm({ ...editForm, vehicle_type: e.target.value as any })}>{VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Vehicle Plate</label><input type="text" className="form-input" value={editForm.vehicle_plate || ''} onChange={e => setEditForm({ ...editForm, vehicle_plate: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Current Location</label><input type="text" className="form-input" value={editForm.current_location || ''} onChange={e => setEditForm({ ...editForm, current_location: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}