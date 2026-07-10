import { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_documents, upload_document, delete_document, verify_document, get_applications } from '../api-client';
import type { DocumentResponse, DocumentRequest, DocumentListParams, ApplicationResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';

function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDocument, setVerifyingDocument] = useState<DocumentResponse | null>(null);
  const [uploadForm, setUploadForm] = useState<DocumentRequest>({
    application_id: '',
    document_type: 'identity',
    file_name: '',
    file_url: ''
  });
  const [verifyForm, setVerifyForm] = useState({ verified: true, notes: '' });
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const [docsResponse, appsResponse] = await Promise.all([
        get_documents(params),
        get_applications({ page_size: 1000 })
      ]);
      setDocuments(docsResponse.documents);
      setApplications(appsResponse.applications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof DocumentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newDoc = await upload_document(uploadForm);
      setDocuments(prev => [newDoc, ...prev]);
      setShowUploadModal(false);
      setUploadForm({
        application_id: '',
        document_type: 'identity',
        file_name: '',
        file_url: ''
      });
      setToast('Document uploaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    setActionLoading(id);
    try {
      await delete_document(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
      setToast('Document deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingDocument) return;
    
    try {
      const updated = await verify_document(verifyingDocument.id, verifyForm.verified, verifyForm.notes);
      setDocuments(prev => prev.map(doc => doc.id === updated.id ? updated : doc));
      setShowVerifyModal(false);
      setVerifyingDocument(null);
      setVerifyForm({ verified: true, notes: '' });
      setToast(`Document ${verifyForm.verified ? 'verified' : 'rejected'} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openVerifyModal = (document: DocumentResponse, verified: boolean) => {
    setVerifyingDocument(document);
    setVerifyForm({ verified, notes: '' });
    setShowVerifyModal(true);
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { key: 'application_id', header: 'Application ID' },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => value ? `${Math.round(Number(value) / 1024)} KB` : 'Unknown'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'created_at',
      header: 'Uploaded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'uploaded' && (
            <>
              <button 
                className="btn btn-sm btn-success" 
                onClick={() => openVerifyModal(row, true)}
                disabled={actionLoading === row.id}
              >
                Verify
              </button>
              <button 
                className="btn btn-sm btn-error" 
                onClick={() => openVerifyModal(row, false)}
                disabled={actionLoading === row.id}
              >
                Reject
              </button>
            </>
          )}
          <button 
            className="btn btn-sm btn-error" 
            onClick={() => handleDelete(row.id)}
            disabled={actionLoading === row.id}
          >
            {actionLoading === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => loadData(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
            + Upload Document
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application ID</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Filter by application ID"
            value={filters.application_id || ''}
            onChange={(e) => handleFilterChange('application_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select
            className="filter-input"
            value={filters.document_type || ''}
            onChange={(e) => handleFilterChange('document_type', e.target.value)}
          >
            <option value="">All</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found"
      />

      {showUploadModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpload}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Application <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={uploadForm.application_id}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, application_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Application</option>
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>
                        {app.application_number} - {app.customer_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Document Type <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-input"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    File Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={255}
                    value={uploadForm.file_name}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    File URL <span className="form-required">*</span>
                  </label>
                  <input
                    type="url"
                    className="form-input"
                    maxLength={500}
                    value={uploadForm.file_url}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_url: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">File Size (bytes)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    value={uploadForm.file_size || ''}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_size: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showVerifyModal && verifyingDocument && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {verifyForm.verified ? 'Verify' : 'Reject'} Document
              </h2>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button>
            </div>
            <form onSubmit={handleVerify}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document</label>
                  <div className="detail-value">{verifyingDocument.file_name}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Action</label>
                  <select
                    className="form-input"
                    value={verifyForm.verified ? 'true' : 'false'}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, verified: e.target.value === 'true' }))}
                  >
                    <option value="true">Verify</option>
                    <option value="false">Reject</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    maxLength={500}
                    rows={3}
                    value={verifyForm.notes}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder={verifyForm.verified ? 'Verification notes...' : 'Rejection reason...'}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowVerifyModal(false)}>
                  Cancel
                </button>
                <button type="submit" className={`btn ${verifyForm.verified ? 'btn-success' : 'btn-error'}`}>
                  {verifyForm.verified ? 'Verify' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentsPage;