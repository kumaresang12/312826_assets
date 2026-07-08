import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_hub, update_hub } from '../api-client';
import type { HubResponse, HubRequest } from '../types';
import { HUB_CITY_OPTIONS, HUB_STATUS_OPTIONS } from '../types';

export default function HubDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [hub, setHub] = useState<HubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<HubRequest>({
    name: '',
    city: 'bangalore',
    address: '',
    daily_capacity: 100,
    area_sqft: 1000,
    status: 'active',
  });

  const loadHub = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_hub(id);
      setHub(data);
      setForm({
        name: data.name,
        city: data.city,
        address: data.address,
        daily_capacity: data.daily_capacity,
        area_sqft: data.area_sqft || 1000,
        status: data.status,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, [id]);

  const handleEdit = async () => {
    if (!hub) return;
    try {
      const updated = await update_hub(hub.id, form);
      setHub(updated);
      setShowEditModal(false);
      setToast('Hub updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getStatusBadge = (status: string) => {
    let className = 'badge-secondary';
    switch (status) {
      case 'active': className = 'badge-success'; break;
      case 'inactive': className = 'badge-secondary'; break;
      case 'maintenance': className = 'badge-warning'; break;
    }
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getCityBadge = (city: string) => {
    let className = 'badge-info';
    switch (city) {
      case 'bangalore': className = 'badge-success'; break;
      case 'mumbai': className = 'badge-info'; break;
      case 'delhi_ncr': className = 'badge-error'; break;
    }
    return <span className={`badge ${className}`}>{city.replace('_', ' ')}</span>;
  };

  const UtilizationBar = ({ percent }: { percent: number }) => {
    const getColorClass = (p: number) => {
      if (p < 70) return '';
      if (p < 90) return 'warning';
      return 'error';
    };

    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '200px' }}>
          <div 
            className={`progress-fill ${getColorClass(percent)}`}
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
        <span style={{ fontSize: '1rem', fontWeight: '500' }}>
          {percent.toFixed(1)}%
        </span>
      </div>
    );
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Hub Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <div className="loading-spinner"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !hub) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Hub Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center', padding: '2rem' }}>
              {error || 'Hub not found'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{hub.name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Hub Information</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{hub.name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">City</div>
                <div className="detail-value">{getCityBadge(hub.city)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">{getStatusBadge(hub.status)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Area</div>
                <div className="detail-value">{hub.area_sqft ? `${hub.area_sqft} sq ft` : 'Not specified'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created At</div>
                <div className="detail-value">{new Date(hub.created_at).toLocaleDateString()}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Updated At</div>
                <div className="detail-value">{new Date(hub.updated_at).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Capacity & Performance</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Daily Capacity</div>
                <div className="detail-value" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                  {hub.daily_capacity}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Orders Today</div>
                <div className="detail-value" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                  {hub.orders_today}
                </div>
              </div>
            </div>
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-item">
                <div className="detail-label">Utilization</div>
                <div className="detail-value">
                  <UtilizationBar percent={hub.utilization_percent} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-header">
            <h3 className="card-title">Address</h3>
          </div>
          <div className="card-content">
            <div className="detail-item">
              <div className="detail-value" style={{ fontSize: '1rem', lineHeight: '1.6' }}>
                {hub.address}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Hub</h3>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">City *</label>
                <select
                  className="form-select"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value as HubCity })}
                  required
                >
                  {HUB_CITY_OPTIONS.map(option => (
                    <option key={option} value={option}>{option.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Address *</label>
                <textarea
                  className="form-textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Daily Capacity *</label>
                <input
                  type="number"
                  className="form-input"
                  min="100"
                  max="1000"
                  value={form.daily_capacity}
                  onChange={(e) => setForm({ ...form, daily_capacity: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Area (sq ft)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1000"
                  value={form.area_sqft}
                  onChange={(e) => setForm({ ...form, area_sqft: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as HubStatus })}
                >
                  {HUB_STATUS_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}