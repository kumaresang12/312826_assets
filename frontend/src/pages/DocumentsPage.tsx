import { useState, useEffect } from 'react'
import { get_documents, get_applications, upload_document, delete_document, download_document } from '../api-client'
import { DataTable, type Column } from '../components/DataTable'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'
import type { DocumentResponse, DocumentListParams, ApplicationResponse } from '../types'

export function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    application_id: '',
    document_type: 'identity_proof' as any,
    description: ''
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadData = async () => {
    try {
      const response = await get_documents(filters);
      setDocuments(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async () => {
    try {
      const response = await get_applications();
      setApplications(response.items);
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file || !uploadForm.application_id) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadForm.file);
      formData.append('application_id', uploadForm.application_id);
      formData.append('document_type', uploadForm.document_type);
      if (uploadForm.description) {
        formData.append('description', uploadForm.description);
      }

      await upload_document(formData);
      setShowUploadModal(false);
      setUploadForm({
        file: null,
        application_id: '',
        document_type: 'identity_proof',
        description: ''
      });
      loadData();
      setToast('Document uploaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    setDeleting(id);
    try {
      await delete_document(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
      setToast('Document deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleDownload = async (id: string) => {
    setDownloading(id);
    try {
      const response = await download_document(id);
      window.open(response.download_url, '_blank');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.replace('_', ' ')}
    </span>
  );

  const formatFileSize = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${Math.round(bytes / Math.pow(1024, i) * 100) / 100} ${sizes[i]}`;
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'original_filename', header: 'Filename' },
    { 
      key: 'document_type', 
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { 
      key: 'file_size', 
      header: 'Size',
      render: (value) => formatFileSize(Number(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Uploaded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleDownload(String(value))}
            disabled={downloading === String(value)}
          >
            {downloading === String(value) ? 'Downloading...' : 'Download'}
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Manage your uploaded documents</p>
      </div>

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="label">Document Type</label>
          <select 
            className="select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters({ ...filters, document_type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Application</label>
          <select 
            className="select"
            value={filters.application_id || ''}
            onChange={(e) => setFilters({ ...filters, application_id: e.target.value || undefined })}
          >
            <option value="">All Applications</option>
            {applications.map(app => (
              <option key={app.id} value={app.id}>{app.application_number}</option>
            ))}
          </select>
        </div>

        <div className="form-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
            Upload Document
          </button>
        </div>
      </div>

      <DataTable data={documents} columns={columns} />

      {showUploadModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpload}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label" htmlFor="application">Application *</label>
                  <select
                    id="application"
                    className="select"
                    value={uploadForm.application_id}
                    onChange={(e) => setUploadForm({ ...uploadForm, application_id: e.target.value })}
                    required
                  >
                    <option value="">Select application</option>
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>{app.application_number}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="label" htmlFor="document_type">Document Type *</label>
                  <select
                    id="document_type"
                    className="select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm({ ...uploadForm, document_type: e.target.value as any })}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="label" htmlFor="file">File *</label>
                  <input
                    type="file"
                    id="file"
                    className="input"
                    onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="label" htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    className="textarea"
                    value={uploadForm.description}
                    onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}