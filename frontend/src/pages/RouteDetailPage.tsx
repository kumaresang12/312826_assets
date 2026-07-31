import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_route, approve_route } from '../api-client';
import type { RouteResponse } from '../types';
export default function RouteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_route(id);
        setRoute(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleApprove = async () => {
    if (!id) return;
    setApproving(true);
    try {
      const updated = await approve_route(id);
      setRoute(updated);
      setToast('Route approved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setApproving(false);
    }
  };
  if (loading) {
    return <div className="loading-page"><div className="loading-spinner"></div></div>;
  }
  if (error || !route) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>{error || 'Route not found'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/routes')}>Back to Routes</button>
      </div>
    );
  }
  const getStatusPill = (status: string) => {
    const cls = status === 'draft' ? 'pill-gray' : status === 'optimized' ? 'pill-purple' : status === 'approved' ? 'pill-blue' : status === 'in_progress' ? 'pill-yellow' : 'pill-green';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getWaypointTypePill = (type: string) => {
    const cls = type === 'pickup' ? 'pill-blue' : type === 'delivery' ? 'pill-green' : 'pill-gray';
    return <span className={`pill ${cls}`}>{type}</span>;
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Route Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/routes')}>← Back</button>
          {route.status === 'optimized' && (
            <button className="btn btn-primary" onClick={handleApprove} disabled={approving}>
              {approving ? 'Approving...' : '✓ Approve Route'}
            </button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Route Info</h3>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <span className="detail-value">{getStatusPill(route.status)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Scheduled Date</span>
            <span className="detail-value">{route.scheduled_date}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Total Distance</span>
            <span className="detail-value">{route.total_distance ? `${route.total_distance.toFixed(1)} km` : '-'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Total Duration</span>
            <span className="detail-value">{route.total_duration ? `${route.total_duration} min` : '-'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Stops</span>
            <span className="detail-value">{route.stop_count}</span>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Vehicle & Depot</h3>
          <div className="detail-row">
            <span className="detail-label">Vehicle</span>
            <span className="detail-value">{route.vehicle_name}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">License Plate</span>
            <span className="detail-value">{route.vehicle_license_plate}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Depot</span>
            <span className="detail-value">{route.depot_name}</span>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Capacity</h3>
          <div className="detail-row">
            <span className="detail-label">Total Weight</span>
            <span className="detail-value">{route.total_weight} kg</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Total Volume</span>
            <span className="detail-value">{route.total_volume} m³</span>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Waypoints ({route.waypoints.length})</h3>
        {route.waypoints.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No waypoints assigned</p>
        ) : (
          <div className="waypoint-list">
            {route.waypoints.sort((a, b) => a.sequence - b.sequence).map(wp => (
              <div key={`${wp.sequence}-${wp.shipment_id}`} className="waypoint-item">
                <div className="waypoint-seq">{wp.sequence}</div>
                <div className="waypoint-info">
                  <div className="waypoint-type">{getWaypointTypePill(wp.type)} {wp.shipment_reference && `· ${wp.shipment_reference}`}</div>
                  <div className="waypoint-address">{wp.address}</div>
                  {wp.estimated_arrival && (
                    <div className="waypoint-time">ETA: {new Date(wp.estimated_arrival).toLocaleTimeString()}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}