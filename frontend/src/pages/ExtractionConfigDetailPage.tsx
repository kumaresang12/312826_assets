import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_extraction_config } from '../api-client';
import type { ExtractionConfigResponse } from '../types';

export default function ExtractionConfigDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [config, setConfig] = useState<ExtractionConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_extraction_config(id);
        setConfig(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading extraction config...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!config) return <div className="empty">Extraction config not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Extraction Config Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {config.id}</div>
        <div className="detail-row"><strong>Name:</strong> {config.name}</div>
        <div className="detail-row"><strong>Document Type:</strong> {config.document_type}</div>
        <div className="detail-row"><strong>Active:</strong> {config.is_active ? 'Yes' : 'No'}</div>
        <div className="detail-row"><strong>Description:</strong> {config.description || '-'}</div>
        <div className="detail-row"><strong>Created:</strong> {config.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {config.updated_at}</div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}