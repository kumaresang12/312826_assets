import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document } from '../api-client';
import type { DocumentResponse } from '../types';

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<DocumentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_document(id);
        setDocument(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading">Loading document...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!document) return <div className="empty">Document not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Document Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {document.id}</div>
        <div className="detail-row"><strong>Filename:</strong> {document.filename}</div>
        <div className="detail-row"><strong>Type:</strong> {document.document_type}</div>
        <div className="detail-row"><strong>Status:</strong> <span className={`status-badge status-${document.status}`}>{document.status}</span></div>
        <div className="detail-row"><strong>Created:</strong> {document.created_at}</div>
        <div className="detail-row"><strong>Updated:</strong> {document.updated_at}</div>
        {document.extracted_data && (
          <div className="detail-row">
            <strong>Extracted Data:</strong>
            <pre>{JSON.stringify(document.extracted_data, null, 2)}</pre>
          </div>
        )}
        {document.metadata && (
          <div className="detail-row">
            <strong>Metadata:</strong>
            <pre>{JSON.stringify(document.metadata, null, 2)}</pre>
          </div>
        )}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}