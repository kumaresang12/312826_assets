import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RouteResponse } from '../types';
import { get_route, optimize_route } from '../api-client';

export default function OptimizePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadRoute(id);
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRoute = async (routeId: string) => {
    try {
      setLoading(true);
      const routeData = await get_route(routeId);
      setRoute(routeData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = async () => {
    if (!route) return;
    try {
      setOptimizing(true);
      const updatedRoute = await optimize_route(route.id);
      setRoute(updatedRoute);
      setToast('Route optimized successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setOptimizing(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading route details...</div>;
  }

  if (!route) {
    return <div className="empty-state">Route not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Optimize Route</h1>
        <p className="page-subtitle">Route #{route.route_number}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Route Details</h2>
          <div>
            <button className="btn btn-secondary" onClick={() => navigate('/routes')}>
              Back to Routes
            </button>
            {route.status === 'DRAFT' && (
              <button
                className="btn btn-primary"
                onClick={handleOptimize}
                disabled={optimizing}
              >
                {optimizing ? 'Optimizing...' : 'Optimize Route'}
              </button>
            )}
          </div>
        </div>

        <div className="card-content">
          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-label">Status</div>
              <div className="summary-value">
                <span className={`status-pill status-${route.status.toLowerCase()}`}>
                  {route.status}
                </span>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Total Stops</div>
              <div className="summary-value">{route.total_stops}</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Distance</div>
              <div className="summary-value">{route.total_distance_km.toFixed(1)} km</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Duration</div>
              <div className="summary-value">{route.estimated_duration_hours.toFixed(1)} hrs</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Weight</div>
              <div className="summary-value">{route.total_weight_kg.toFixed(1)} kg</div>
            </div>
            <div className="summary-card">
              <div className="summary-label">Volume</div>
              <div className="summary-value">{route.total_volume_m3.toFixed(1)} m³</div>
            </div>
          </div>

          {route.optimization_score && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Optimization Score</h3>
              </div>
              <div className="card-content">
                <div className="summary-value">{route.optimization_score.toFixed(2)}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}