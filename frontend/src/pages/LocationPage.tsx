import { useState } from 'react';
import { update_driver_location } from '../api-client';
export default function LocationPage() {
  const [driverId, setDriverId] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleUpdate = async () => {
    if (!driverId || !lat || !lng) return;
    setLoading(true);
    try {
      await update_driver_location(driverId, { latitude: Number(lat), longitude: Number(lng) });
      setToast('Location updated');
      setTimeout(() => setToast(null), 3000);
    } catch (e) { setToast((e as Error).message); setTimeout(() => setToast(null), 3000); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Update Driver Location</h1>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label required">Driver ID</label>
          <input className="form-input" value={driverId} onChange={e => setDriverId(e.target.value)} placeholder="Driver UUID" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label required">Latitude</label>
            <input type="number" step="any" className="form-input" value={lat} onChange={e => setLat(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label required">Longitude</label>
            <input type="number" step="any" className="form-input" value={lng} onChange={e => setLng(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleUpdate} disabled={loading || !driverId}>{loading ? 'Updating...' : 'Update Location'}</button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}