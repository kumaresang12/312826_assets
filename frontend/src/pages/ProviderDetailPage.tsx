import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_provider } from '../api-client';
import type { ProviderResponse } from '../types';

export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [provider, setProvider] = useState<ProviderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadProvider(id);
    }
  }, [id]);

  const loadProvider = async (providerId: string) => {
    try {
      setLoading(true);
      const response = await get_provider(providerId);
      setProvider(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading provider...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!provider) return <div className="error">Provider not found</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h1>{provider.title} {provider.first_name} {provider.last_name}</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Provider Information</h2>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Full Name</div>
              <div className="detail-value">
                {provider.title} {provider.first_name} {provider.last_name}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Specialty</div>
              <div className="detail-value">
                {provider.specialty.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">License Number</div>
              <div className="detail-value">{provider.license_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{provider.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{provider.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge ${
                  provider.status === 'active' ? 'badge-green' :
                  provider.status === 'inactive' ? 'badge-gray' : 'badge-yellow'
                }`}>
                  {provider.status.replace('_', ' ')}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">
                {new Date(provider.created_at).toLocaleDateString()}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">
                {new Date(provider.updated_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}