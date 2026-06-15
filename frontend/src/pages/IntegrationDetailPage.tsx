import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_integration } from '../api-client';
import type { IntegrationResponse } from '../types';

export default function IntegrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [integration, setIntegration] = useState<IntegrationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_integration(id);
        setIntegration(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading integration...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!integration) return <div className="empty">Integration not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Integration Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {integration.id}</div>
        <div className="detail-row"><strong>Name:</strong> {integration.name}</div>
        <div className="detail-row"><strong>Type:</strong> {integration.integration_type}</div>
        <div className="detail-row"><strong>Active:</strong> {integration.is_active ? 'Yes' : 'No'}</div>
        <div className="detail-row"><strong>Description:</strong> {integration.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {integration.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {integration.updated_at}</div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}