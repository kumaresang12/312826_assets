import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_store, update_store } from '../api-client';
import type { StoreResponse, StoreUpdate, Priority } from '../types';
import { PRIORITY_OPTIONS } from '../types';
export default function StoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [store, setStore] = useState<StoreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<StoreUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_store(id);
      setStore(data);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!store) return;
    setForm({ name: store.name, address: store.address, latitude: store.latitude, longitude: store.longitude, phone: store.phone, priority: store.priority, contact_name: store.contact_name });
    setShowEdit(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_store(id, form);
      setStore(updated);
      setShowEdit(false);
      setToast('Store updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!store) return <div className="empty-state"><p>Store not found</p><button className="btn btn-secondary" onClick={() => navigate('/stores')}>Back</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/stores')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{store.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><label>Address</label><p>{store.address}</p></div>
          <div className="detail-item"><label>Priority</label><p><span className={`pill pill-${store.priority}`}>{store.priority}</span></p></div>
          <div className="detail-item"><label>Latitude</label><p>{store.latitude}</p></div>
          <div className="detail-item"><label>Longitude</label><p>{store.longitude}</p></div>
          <div className="detail-item"><label>Phone</label><p>{store.phone || '-'}</p></div>
          <div className="detail-item"><label>Contact Name</label><p>{store.contact_name || '-'}</p></div>
          <div className="detail-item"><label>Created</label><p>{new Date(store.created_at).toLocaleString()}</p></div>
          <div className="detail-item"><label>Updated</label><p>{new Date(store.updated_at).toLocaleString()}</p></div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Store</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="input form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={150} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input className="input form-input" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} maxLength={300} />
                </div>
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input type="number" step="any" min="-90" max="90" className="input form-input" value={form.latitude || ''} onChange={e => setForm({ ...form, latitude: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input type="number" step="any" min="-180" max="180" className="input form-input" value={form.longitude || ''} onChange={e => setForm({ ...form, longitude: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} maxLength={20} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select form-input" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Name</label>
                  <input className="input form-input" value={form.contact_name || ''} onChange={e => setForm({ ...form, contact_name: e.target.value })} maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}