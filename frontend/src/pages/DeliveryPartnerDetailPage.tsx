import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_delivery_partner, update_delivery_partner, update_delivery_partner_status } from '../api-client';
import type { DeliveryPartnerResponse, DeliveryPartnerUpdate, PartnerStatus, VehicleType } from '../types';
import { PARTNER_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';

export default function DeliveryPartnerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [partner, setPartner] = useState<DeliveryPartnerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [form, setForm] = useState<DeliveryPartnerUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await get_delivery_partner(id);
        setPartner(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openEdit = () => {
    if (!partner) return;
    setForm({
      name: partner.name,
      phone: partner.phone,
      email: partner.email || '',
      vehicle_type: partner.vehicle_type,
      vehicle_number: partner.vehicle_number,
      license_number: partner.license_number || '',
      status: partner.status
    });
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_delivery_partner(id, form);
      setPartner(updated);
      setEditModalOpen(false);
      showToast('Partner updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: PartnerStatus) => {
    if (!id) return;
    try {
      const updated = await update_delivery_partner_status(id, newStatus);
      setPartner(updated);
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusPillClass = (s: PartnerStatus) => {
    if (s === 'available') return 'pill pill-green';
    if (s === 'on_delivery') return 'pill pill-blue';
    return 'pill pill-gray';
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!partner) return <div className="error">Partner not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{partner.name}</h1>
          <p className="detail-subtitle">{partner.vehicle_type.charAt(0).toUpperCase() + partner.vehicle_type.slice(1)} • {partner.vehicle_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <label>Status</label>
            <p>
              <select className="inline-select" value={partner.status} onChange={e => handleStatusChange(e.target.value as PartnerStatus)}>
                {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </p>
          </div>
          <div className="detail-item"><label>Phone</label><p>{partner.phone}</p></div>
          <div className="detail-item"><label>Email</label><p>{partner.email || '-'}</p></div>
          <div className="detail-item"><label>Vehicle Type</label><p>{partner.vehicle_type.charAt(0).toUpperCase() + partner.vehicle_type.slice(1)}</p></div>
          <div className="detail-item"><label>Vehicle Number</label><p>{partner.vehicle_number}</p></div>
          <div className="detail-item"><label>License Number</label><p>{partner.license_number || '-'}</p></div>
          <div className="detail-item"><label>Rating</label><p>{partner.rating ? `${partner.rating.toFixed(1)} ⭐` : 'No ratings'}</p></div>
          <div className="detail-item"><label>Total Deliveries</label><p>{partner.total_deliveries}</p></div>
          <div className="detail-item"><label>Joined</label><p>{formatDate(partner.created_at)}</p></div>
          <div className="detail-item"><label>Last Updated</label><p>{formatDate(partner.updated_at)}</p></div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Partner</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Name</label>
                <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Vehicle Type</label>
                <select value={form.vehicle_type || 'motorcycle'} onChange={e => setForm({ ...form, vehicle_type: e.target.value as VehicleType })}>
                  {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Vehicle Number</label>
                <input value={form.vehicle_number || ''} onChange={e => setForm({ ...form, vehicle_number: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>License Number</label>
                <input value={form.license_number || ''} onChange={e => setForm({ ...form, license_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || 'offline'} onChange={e => setForm({ ...form, status: e.target.value as PartnerStatus })}>
                  {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}