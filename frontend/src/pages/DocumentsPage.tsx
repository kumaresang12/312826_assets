import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_documents, update_document_status, download_document } from '../api-client';
import type { DocumentResponse, DocumentListParams, DocumentType, DocumentStatus } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<DocumentResponse | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_documents(params);
      setDocuments(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof DocumentListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleDownload = async (doc: DocumentResponse) => {
    try {
      const blob = await download_document(doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleReview = (doc: DocumentResponse) => {
    setSelectedDocument(doc);
    setReviewNotes(doc.review_notes || '');
    setShowReviewModal(true);
  };

  const handleReviewSubmit = async (status: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW') => {
    if (!selectedDocument) return;
    
    try {
      await update_document_status(selectedDocument.id, { status, review_notes: reviewNotes });
      setShowReviewModal(false);
      setSelectedDocument(null);
      setReviewNotes('');
      setToast('Document status updated');
      loadDocuments(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getStatusClass = (status: DocumentStatus) => {
    switch (status) {
      case 'NOT_SUBMITTED': return 'status-pending';
      case 'RECEIVED': return 'status-pending';
      case 'UNDER_REVIEW': return 'status-under-review';
      case 'APPROVED': return 'status-approved';
      case 'REJECTED': return 'status-rejected';
      default: return 'status-pending';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'document_type', header: 'Type' },
    { 
      key: 'name', 
      header: 'Name',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-primary"
          onClick={() => handleDownload(row)}
        >
          {row.name}
        </button>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(value as DocumentStatus)}`}>
          {value as string}
        </span>
      )
    },
    { key: 'file_type', header: 'File Type' },
    { 
      key: 'file_size', 
      header: 'Size',
      render: (value) => formatFileSize(value as number)
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    { key: 'review_notes', header: 'Notes' },
    { 
      key: 'id', 
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleReview(row)}
        >
          Review
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Documents</h1>
        <p>Review and manage employee documents</p>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label>Employee Search</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search employee"
              onChange={(e) => handleFilterChange('employee_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Document Type</label>
            <select
              multiple
              className="form-control"
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value) as DocumentType[];
                handleFilterChange('document_type', values);
              }}
            >
              {DOCUMENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Status</label>
            <select
              multiple
              className="form-control"
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value) as DocumentStatus[];
                handleFilterChange('status', values);
              }}
            >
              {DOCUMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found"
      />

      {showReviewModal && selectedDocument && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Review Document</h2>
              <button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Document</label>
                <p>{selectedDocument.name} - {selectedDocument.employee_name}</p>
              </div>
              <div className="form-group">
                <label>Review Notes</label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add review notes..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowReviewModal(false)}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={() => handleReviewSubmit('UNDER_REVIEW')}
              >
                Under Review
              </button>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={() => handleReviewSubmit('APPROVED')}
              >
                Approve
              </button>
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={() => handleReviewSubmit('REJECTED')}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}