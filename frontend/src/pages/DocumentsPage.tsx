import { useEffect, useState } from 'react';
import { list_user_documents, upload_document, delete_document } from '../api-client';
import type { DocumentResponse, DocumentUploadRequest, DocumentType, ContentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [docType, setDocType] = useState<DocumentType>('ID_PROOF');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  useEffect(() => {
    loadDocuments();
  }, []);
  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await list_user_documents();
      setDocuments(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5242880) {
        setToast('File size must be less than 5MB');
        return;
      }
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        setToast('Only PDF, JPEG, and PNG files are allowed');
        return;
      }
      setSelectedFile(file);
    }
  };
  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadProgress(10);
    try {
      const uploadReq: DocumentUploadRequest = {
        document_type: docType,
        file_name: selectedFile.name,
        content_type: selectedFile.type as ContentType,
        file_size: selectedFile.size
      };
      setUploadProgress(30);
      const uploadRes = await upload_document(uploadReq);
      setUploadProgress(50);
      await fetch(uploadRes.upload_url, {
        method: 'PUT',
        body: selectedFile,
        headers: { 'Content-Type': selectedFile.type }
      });
      setUploadProgress(100);
      setToast('Document uploaded successfully');
      setSelectedFile(null);
      setShowUpload(false);
      loadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      setDocuments(documents.filter(d => d.id !== id));
      setToast('Document deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const cls: Record<string, string> = {
      PENDING: 'pill-gray', UPLOADED: 'pill-blue', VERIFIED: 'pill-green', REJECTED: 'pill-red'
    };
    return <span className={`pill ${cls[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getDocIcon = (type: string) => {
    const icons: Record<string, string> = {
      ID_PROOF: '🪪', ADDRESS_PROOF: '🏠', EDUCATIONAL_CERTIFICATE: '🎓'
    };
    return icons[type] || '📄';
  };
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };
  if (loading) return <div className="card">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1>My Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowUpload(true)}>+ Upload Document</button>
      </div>
      <div className="card">
        {documents.length === 0 ? (
          <div className="empty-state">
            <p>No documents uploaded yet. Upload your required documents to complete your application.</p>
          </div>
        ) : (
          <div className="document-list">
            {documents.map(doc => (
              <div key={doc.id} className="document-item">
                <div className="document-info">
                  <div className="document-icon">{getDocIcon(doc.document_type)}</div>
                  <div className="document-details">
                    <h4>{doc.file_name}</h4>
                    <p>{doc.document_type.replace(/_/g, ' ')} • {formatSize(doc.file_size)}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {getStatusPill(doc.status)}
                  {doc.download_url && (
                    <a href={doc.download_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">View</a>
                  )}
                  <button className="action-btn delete" onClick={() => handleDelete(doc.id)} title="Delete">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUpload(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Document Type *</label>
                <select value={docType} onChange={e => setDocType(e.target.value as DocumentType)}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>File *</label>
                <label className="upload-area">
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileSelect} />
                  {selectedFile ? (
                    <div>
                      <strong>{selectedFile.name}</strong>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>{formatSize(selectedFile.size)}</p>
                    </div>
                  ) : (
                    <div>
                      <p>📄 Click to select a file</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>PDF, JPEG, or PNG (max 5MB)</p>
                    </div>
                  )}
                </label>
              </div>
              {uploadProgress > 0 && (
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={uploading || !selectedFile}>
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}