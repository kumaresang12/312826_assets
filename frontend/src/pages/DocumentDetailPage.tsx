import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_document, update_document } from '../api-client'
import { DOCUMENT_STATUS_OPTIONS } from '../types'
import type { DocumentResponse, DocumentUpdateRequest } from '../types'

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<DocumentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<DocumentUpdateRequest>({
    status: 'pending',
    verification_notes: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      try {
        const data = await get_document(id);
        setDocument(data);
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleEdit = () => {
    if (!document) return;
    setForm({
      status: document.status,
      verification_notes: document.verification_notes || '',
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!document) return;
    try {
      const updated = await update_document(document.id, form);
      setDocument(updated);
      setShowEditModal(false);
      setToast('Document status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="page">
        <div className="empty-state">
          <p>Document not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Document Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Status
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          {document.file_name}
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <div>
              <strong>Document Type:</strong> {document.document_type.replace('_', ' ').toUpperCase()}
            </div>
            <div>
              <strong>Loan ID:</strong> {document.loan_id}
            </div>
            <div>
              <strong>File URL:</strong> 
              <a href={document.file_url} target="_blank" rel="noopener noreferrer" style={{ marginLeft: '0.5rem' }}>
                View File
              </a>
            </div>
            <div>
              <strong>Description:</strong> {document.description || 'N/A'}
            </div>
            <div>
              <strong>Status:</strong>
              <span className={`status-pill status-${document.status}`} style={{ marginLeft: '0.5rem' }}>
                {document.status.toUpperCase()}
              </span>
            </div>
            <div>
              <strong>Verification Notes:</strong> {document.verification_notes || 'N/A'}
            </div>
            <div>
              <strong>Uploaded:</strong> {new Date(document.uploaded_at).toLocaleString()}
            </div>
            <div>
              <strong>Verified:</strong> {document.verified_at ? new Date(document.verified_at).toLocaleString() : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Document Status</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.status}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {DOCUMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>
                      {status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Verification Notes</label>
                <textarea 
                  className="form-input" 
                  rows={3}
                  maxLength={500}
                  value={form.verification_notes}
                  onChange={(e) => setForm(prev => ({ ...prev, verification_notes: e.target.value }))}
                  style={{ resize: 'vertical', height: 'auto' }}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}