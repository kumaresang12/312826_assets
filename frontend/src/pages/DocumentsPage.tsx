import { useState, useEffect } from 'react';
import { upload_document, get_document, delete_document, download_document } from '../api-client';
import type { DocumentResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    document_type: 'IDENTITY' as const,
    application_id: '',
    file: null as File | null
  });
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setUploadForm({ ...uploadForm, file });
  };

  const handleUpload = async () => {
    if (!uploadForm.file || !uploadForm.application_id) {
      setToast('Please select a file and enter application ID');
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadForm.file);
    formData.append('document_type', uploadForm.document_type);
    formData.append('application_id', uploadForm.application_id);

    try {
      const newDocument = await upload_document(formData);
      setDocuments([newDocument, ...documents]);
      setShowUploadModal(false);
      setUploadForm({
        document_type: 'IDENTITY',
        application_id: '',
        file: null
      });
      setToast('Document uploaded successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    setDeleting(documentId);
    try {
      await delete_document(documentId);
      setDocuments(documents.filter(d => d.id !== documentId));
      setToast('Document deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleDownload = async (documentId: string, filename: string) => {
    try {
      const blob = await download_document(documentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { key: 'file_size', header: 'Size', render: (value) => `${Math.round(Number(value) / 1024)} KB` },
    { key: 'uploaded_at', header: 'Uploaded', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-outline"
            onClick={() => handleDownload(String(value), row.filename)}
          >
            Download
          </button>
          <button 
            className="btn btn-danger"
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Manage application documents</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          Upload Document
        </button>
      </div>

      <DataTable data={documents} columns={columns} loading={loading} />

      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Application ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={uploadForm.application_id}
                  onChange={(e) => setUploadForm({...uploadForm, application_id: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <select
                  className="form-select"
                  value={uploadForm.document_type}
                  onChange={(e) => setUploadForm({...uploadForm, document_type: e.target.value as any})}
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File (PDF, JPG, PNG only)</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-primary" onClick={handleUpload}>
                  Upload Document
                </button>
                <button className="btn btn-outline" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}