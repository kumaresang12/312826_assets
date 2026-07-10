import { useState } from 'react'
import { upload_document, delete_document } from '../api-client'
import type { DocumentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [registrationId, setRegistrationId] = useState('');
  const [selectedType, setSelectedType] = useState<string>('transcript');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !registrationId.trim()) {
      setToast('Please select a file and enter registration ID');
      return;
    }

    try {
      setUploading(true);
      const document = await upload_document(selectedFile, selectedType, registrationId.trim());
      setDocuments([document, ...documents]);
      setSelectedFile(null);
      setToast('Document uploaded successfully');
      
      // Reset file input
      const fileInput = window.document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await delete_document(id);
      setDocuments(documents.filter(d => d.id !== id));
      setToast('Document deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Document Management</h1>
        <p className="page-description">Upload and manage registration documents</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload Document</h2>
        </div>
        <div className="card-content">
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Registration ID *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter registration ID"
                value={registrationId}
                onChange={(e) => setRegistrationId(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Document Type *</label>
              <select
                className="form-select"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                {DOCUMENT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Select File *</label>
              <input
                type="file"
                className="form-input"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={handleFileSelect}
              />
              {selectedFile && (
                <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: '0.5rem' }}>
                  Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">&nbsp;</label>
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={uploading || !selectedFile || !registrationId.trim()}
              >
                {uploading ? 'Uploading...' : 'Upload Document'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {documents.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Uploaded Documents</h2>
          </div>
          <div className="card-content">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Registration ID</th>
                    <th>Verified</th>
                    <th>Uploaded</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map(doc => (
                    <tr key={doc.id}>
                      <td>{doc.filename}</td>
                      <td>
                        <span className="status-badge status-draft">
                          {doc.document_type.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{formatFileSize(doc.file_size)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                        {doc.registration_id}
                      </td>
                      <td>
                        {doc.is_verified ? (
                          <span className="status-badge status-approved">Verified</span>
                        ) : (
                          <span className="status-badge status-pending">Pending</span>
                        )}
                      </td>
                      <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="actions-cell">
                          <a
                            href={doc.upload_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                          >
                            View
                          </a>
                          <button
                            className="btn btn-error btn-sm"
                            onClick={() => handleDelete(doc.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}