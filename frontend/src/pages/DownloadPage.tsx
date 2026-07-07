import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, download_document } from '../api-client';
import type { DocumentResponse } from '../types';

export default function DownloadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<DocumentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      navigate('/documents');
      return;
    }

    const loadDocument = async () => {
      try {
        const doc = await get_document(id);
        setDocument(doc);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadDocument();
  }, [id, navigate]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleDownload = async () => {
    if (!document) return;
    
    try {
      const blob = await download_document(document.id);
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = document.file_name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading document...</div>;
  }

  if (!document) {
    return (
      <div className="empty-state">
        <h3>Document not found</h3>
        <button className="btn btn-primary" onClick={() => navigate('/documents')}>
          Back to Documents
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Document Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="section-card">
        <div className="section-content">
          <div className="employee-detail-grid">
            <div className="detail-field">
              <label>Document Name</label>
              <span>{document.name}</span>
            </div>
            <div className="detail-field">
              <label>Employee</label>
              <span>{document.employee_name}</span>
            </div>
            <div className="detail-field">
              <label>Type</label>
              <span>{document.document_type}</span>
            </div>
            <div className="detail-field">
              <label>Status</label>
              <span className={`status-pill status-${document.status.toLowerCase().replace('_', '-')}`}>
                {document.status}
              </span>
            </div>
            <div className="detail-field">
              <label>File Name</label>
              <span>{document.file_name}</span>
            </div>
            <div className="detail-field">
              <label>File Size</label>
              <span>{Math.round(document.file_size / 1024)} KB</span>
            </div>
            <div className="detail-field">
              <label>Created At</label>
              <span>{new Date(document.created_at).toLocaleString()}</span>
            </div>
            <div className="detail-field">
              <label>Description</label>
              <span>{document.description || 'No description'}</span>
            </div>
          </div>

          {document.review_notes && (
            <div className="detail-field">
              <label>Review Notes</label>
              <span>{document.review_notes}</span>
            </div>
          )}

          <div style={{ marginTop: '2rem' }}>
            <button className="btn btn-primary" onClick={handleDownload}>
              Download File
            </button>
          </div>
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