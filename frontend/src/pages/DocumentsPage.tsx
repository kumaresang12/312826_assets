import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_documents, get_students, create_document, update_document, delete_document } from '../api-client'
import type { Document, DocumentCreate, DocumentUpdate, DocumentsListParams, Student } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reviewingDocument, setReviewingDocument] = useState<Document | null>(null);
  const [filters, setFilters] = useState<DocumentsListParams>({});
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async (params: DocumentsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_documents(params);
      setDocuments(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const data = await get_students({ page_size: 100 });
      setStudents(data.items);
    } catch (e) {
      console.error('Failed to load students:', e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadStudents();
  }, []);

  useEffect(() => {
    const params = { ...filters };
    if (selectedTypes.length > 0) {
      params.document_type = selectedTypes.join(',');
    }
    loadData(params);
  }, [filters, selectedTypes]);

  const updateFilters = (newFilters: Partial<DocumentsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handleTypeFilter = (type: string, checked: boolean) => {
    if (checked) {
      setSelectedTypes([...selectedTypes, type]);
    } else {
      setSelectedTypes(selectedTypes.filter(t => t !== type));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: DocumentCreate = {
      student_id: formData.get('student_id') as string,
      document_type: formData.get('document_type') as 'transcript' | 'immunization' | 'visa' | 'photo_id' | 'other',
      filename: formData.get('filename') as string,
      file_size: Number(formData.get('file_size')),
      file_url: formData.get('file_url') as string
    };
    
    try {
      await create_document(data);
      setShowCreateModal(false);
      setToast('Document uploaded successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!reviewingDocument) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: DocumentUpdate = {
      status: formData.get('status') as 'pending' | 'submitted' | 'approved' | 'rejected',
      review_notes: formData.get('review_notes') as string || null
    };
    
    try {
      const updated = await update_document(reviewingDocument.id, data);
      setReviewingDocument(null);
      setToast('Document reviewed successfully');
      setDocuments(documents.map(d => d.id === updated.id ? updated : d));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (doc: Document) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await delete_document(doc.id);
      setToast('Document deleted successfully');
      setDocuments(documents.filter(d => d.id !== doc.id));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  };

  const columns: Column<Document>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value: Document[keyof Document]) => getStudentName(String(value))
    },
    { key: 'document_type', header: 'Type' },
    { key: 'filename', header: 'Filename' },
    { 
      key: 'file_size', 
      header: 'Size', 
      render: (value: Document[keyof Document]) => `${Math.round(Number(value) / 1024)} KB` 
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: Document[keyof Document]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'created_at', header: 'Uploaded', render: (value: Document[keyof Document]) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (value: Document[keyof Document], row: Document) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline" onClick={() => window.open(row.file_url, '_blank')}>
            Download
          </button>
          <button className="btn btn-secondary" onClick={() => setReviewingDocument(row)}>
            Review
          </button>
          <button className="btn btn-error" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading && documents.length === 0) {
    return <div className="loading">Loading documents...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Review and manage student document submissions</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search by student..."
            className="input"
            value={filters.student_id || ''}
            onChange={(e) => updateFilters({ student_id: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {DOCUMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Upload Document
          </button>
        </div>

        <div className="checkbox-group">
          <strong>Document Types:</strong>
          {DOCUMENT_TYPE_OPTIONS.map(type => (
            <label key={type} className="checkbox-item">
              <input
                type="checkbox"
                checked={selectedTypes.includes(type)}
                onChange={(e) => handleTypeFilter(type, e.target.checked)}
              />
              {type}
            </label>
          ))}
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable data={documents} columns={columns} />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Upload Document</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select name="student_id" className="form-select" required>
                  <option value="">Select Student</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select name="document_type" className="form-select" required>
                  <option value="">Select Type</option>
                  {DOCUMENT_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Filename *</label>
                <input type="text" name="filename" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">File Size (bytes) *</label>
                <input type="number" name="file_size" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">File URL *</label>
                <input type="url" name="file_url" className="form-input" required />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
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

      {reviewingDocument && (
        <div className="modal-overlay" onClick={() => setReviewingDocument(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Review Document</h2>
            <p><strong>Student:</strong> {getStudentName(reviewingDocument.student_id)}</p>
            <p><strong>Document:</strong> {reviewingDocument.filename}</p>
            <form onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select name="status" className="form-select" defaultValue={reviewingDocument.status} required>
                  {DOCUMENT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Review Notes</label>
                <textarea 
                  name="review_notes" 
                  className="form-textarea" 
                  defaultValue={reviewingDocument.review_notes || ''}
                ></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setReviewingDocument(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}