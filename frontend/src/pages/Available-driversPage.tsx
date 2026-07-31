import { useState } from 'react';
import { list_available_drivers } from '../api-client';
import type { AvailableDriverScore } from '../types';
import { VEHICLE_TYPE_OPTIONS } from '../types';
export default function AvailableDriversPage() {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [radius, setRadius] = useState('10');
  const [drivers, setDrivers] = useState<AvailableDriverScore[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSearch = async () => {
    if (!lat || !lng) return;
    setLoading(true);
    setError(null);
    try {
      const res = await list_available_drivers({
        latitude: Number(lat),
        longitude: Number(lng),
        vehicle_type: vehicleType || undefined,
        radius_km: Number(radius) || undefined
      });
      setDrivers(res.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Available Drivers</h1>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div className="form-group">
            <label className="form-label required">Latitude</label>
            <input type="number" step="any" className="form-input" value={lat} onChange={e => setLat(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label required">Longitude</label>
            <input type="number" step="any" className="form-input" value={lng} onChange={e => setLng(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Vehicle Type</label>
            <select className="form-select" value={vehicleType} onChange={e => setVehicleType(e.target.value)}>
              <option value="">Any</option>
              {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Radius (km)</label>
            <input type="number" className="form-input" value={radius} onChange={e => setRadius(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleSearch} disabled={loading || !lat || !lng}>{loading ? 'Searching...' : 'Find Drivers'}</button>
      </div>
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {drivers.length > 0 && (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Distance</th>
                <th>Rating</th>
                <th>Proximity Score</th>
                <th>Total Score</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map(d => (
                <tr key={d.driver.id}>
                  <td>{d.driver.name}</td>
                  <td>{d.distance_km.toFixed(2)} km</td>
                  <td><span className="stars">{'★'.repeat(Math.round(d.driver.rating))}{'☆'.repeat(5 - Math.round(d.driver.rating))}</span></td>
                  <td>{d.proximity_score.toFixed(2)}</td>
                  <td><strong>{d.total_score.toFixed(2)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && drivers.length === 0 && lat && lng && <div className="empty-state"><div className="empty-state-title">No drivers found</div></div>}
    </div>
  );
}