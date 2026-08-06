import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { DocumentResponse, DocumentsListParams, UploadDocumentInput, ApplicationResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import { get_documents, upload_document, delete_document, verify_document, get_applications } from '../api-client';

const DocumentsPage = () => {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentsListParams>({});
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [form, setForm] = useState<UploadDocumentInput>({
    file: null as any,
    application_id: '',
    document_type: 'income_verification',
    description: '',
  });

  const loadDocuments = async (params: DocumentsListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_documents(params);
      setDocuments(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async () => {
    try {
      const response = await get_applications({ page_size: 1000 });
      setApplications(response.data);
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  };

  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);

  useEffect(() => {
    loadApplications();
  }, []);

  const handleFilterChange = (key: keyof DocumentsListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleUpload = async () => {
    if (!form.file) return;
    try {
      const newDocument = await upload_document(form);
      setDocuments(prev => [newDocument, ...prev]);
      setShowUploadModal(false);
      setForm({
        file: null as any,
        application_id: '',
        document_type: 'income_verification',
        description: '',
      });
      setToast('Document uploaded successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
      setToast('Document deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleVerify = async (id: string, status: 'verified' | 'rejected') => {
    try {
      const updated = await verify_document(id, { verification_status: status });
      setDocuments(prev => prev.map(doc => doc.id === id ? updated : doc));
      setToast(`Document ${status} successfully`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handlePreview = (url: string) => {
    setPreviewUrl(url);
    setShowPreviewModal(true);
  };

  const getApplicationNumber = (applicationId: string) => {
    const app = applications.find(a => a.id === applicationId);
    return app?.application_number || 'Unknown';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    {
      key: 'document_type',
      header: 'Document Type',
      render: (value) => String(value).replace('_', ' '),
    },
    {
      key: 'application_id',
      header: 'Application #',
      render: (value) => getApplicationNumber(String(value)),
    },
    {
      key: 'file_size',
      header: 'File Size',
      render: (value) => formatFileSize(Number(value)),
    },
    {
      key: 'verification_status',
      header: 'Verification Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'verified_by',
      header: 'Verified By',
      render: (value) => value || 'Not verified',
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handlePreview(row.download_url)}
          >
            Preview
          </button>
          {row.verification_status === 'pending' && (
            <>
              <button
                className="btn btn-sm btn-success"
                onClick={() => handleVerify(row.id, 'verified')}
              >
                Verify
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleVerify(row.id, 'rejected')}
              >
                Reject
              </button>
            </>
          )}
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Manage application documents and verification</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card filters-card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button
            className="btn btn-primary"
            onClick={() => setShowUploadModal(true)}
          >
            Upload Document
          </button>
        </div>
        <div className="card-content">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Document Type</label>
              <select
                className="form-select"
                value={filters.document_type || ''}
                onChange={(e) => handleFilterChange('document_type', e.target.value)}
              >
                <option value="">All Types</option>
                {DOCUMENT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Verification Status</label>
              <select
                className="form-select"
                value={filters.verification_status || ''}
                onChange={(e) => handleFilterChange('verification_status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {VERIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Application</label>
              <select
                className="form-select"
                value={filters.application_id || ''}
                onChange={(e) => handleFilterChange('application_id', e.target.value)}
              >
                <option value="">All Applications</option>
                {applications.map(app => (
                  <option key={app.id} value={app.id}>
                    {app.application_number}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found"
      />

      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button
                className="modal-close"
                onClick={() => setShowUploadModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Application *</label>
                <select
                  className="form-select"
                  value={form.application_id}
                  onChange={(e) => setForm(prev => ({ ...prev, application_id: e.target.value }))}
                  required
                >
                  <option value="">Select Application</option>
                  {applications.map(app => (
                    <option key={app.id} value={app.id}>
                      {app.application_number}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  value={form.document_type}
                  onChange={(e) => setForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                  required
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setForm(prev => ({ ...prev, file: e.target.files?.[0] || null as any }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowUploadModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={!form.file || !form.application_id}
              >
                Upload Document
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreviewModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '80vw', maxHeight: '80vh' }}>
            <div className="modal-header">
              <h2 className="modal-title">Document Preview</h2>
              <button
                className="modal-close"
                onClick={() => setShowPreviewModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <iframe
                src={previewUrl}
                style={{ width: '100%', height: '500px', border: 'none' }}
                title="Document Preview"
              />
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowPreviewModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
};

export default DocumentsPage;