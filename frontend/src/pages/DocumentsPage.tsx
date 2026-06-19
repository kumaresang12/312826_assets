import { useState, useEffect } from 'react';
import { list_documents, create_document, update_document, delete_document, list_students } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentUpdate, DocumentListParams, StudentResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDocument, setVerifyingDocument] = useState<DocumentResponse | null>(null);
  const [createForm, setCreateForm] = useState<DocumentCreate>({ student_id: '', document_type: 'other', file_name: '', file_size: 0, s3_key: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentUpdate>({});
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadDocuments = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadStudents = async () => {
    try {
      const res = await list_students({ page_size: 100 });
      setStudents(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    loadStudents();
  }, []);
  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);
  const handleCreate = async () => {
    try {
      await create_document(createForm);
      showToast('Document uploaded successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ student_id: '', document_type: 'other', file_name: '', file_size: 0, s3_key: '' });
      loadDocuments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleVerify = async () => {
    if (!verifyingDocument) return;
    try {
      await update_document(verifyingDocument.id, verifyForm);
      showToast('Document updated successfully', 'success');
      setShowVerifyModal(false);
      setVerifyingDocument(null);
      loadDocuments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      showToast('Document deleted successfully', 'success');
      loadDocuments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openVerifyModal = (doc: DocumentResponse) => {
    setVerifyingDocument(doc);
    setVerifyForm({ verification_status: doc.verification_status, rejection_reason: doc.rejection_reason });
    setShowVerifyModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type' },
    { key: 'file_size', header: 'Size', render: v => formatFileSize(Number(v)) },
    { key: 'verification_status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openVerifyModal(row)} title="Verify">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Upload Document</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: e.target.value || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={documents} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student <span className="required">*</span></label>
                <select className="form-select" value={createForm.student_id} onChange={e => setCreateForm(f => ({ ...f, student_id: e.target.value }))}>
                  <option value="">Select a student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.email})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.document_type} onChange={e => setCreateForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.file_name} onChange={e => setCreateForm(f => ({ ...f, file_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File Size (bytes) <span className="required">*</span></label>
                <input type="number" className="form-input" min="1" value={createForm.file_size || ''} onChange={e => setCreateForm(f => ({ ...f, file_size: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File Type</label>
                <input type="text" className="form-input" placeholder="e.g., application/pdf" value={createForm.file_type || ''} onChange={e => setCreateForm(f => ({ ...f, file_type: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">S3 Key <span className="required">*</span></label>
                <input type="text" className="form-input" placeholder="e.g., documents/student123/file.pdf" value={createForm.s3_key} onChange={e => setCreateForm(f => ({ ...f, s3_key: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.student_id || !createForm.file_name || !createForm.s3_key}>Upload</button>
            </div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyingDocument && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>
                <strong>{verifyingDocument.file_name}</strong> - {verifyingDocument.document_type}
              </p>
              <div className="form-group">
                <label className="form-label">Verification Status</label>
                <select className="form-select" value={verifyForm.verification_status || ''} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as DocumentUpdate['verification_status'] }))}>
                  {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {verifyForm.verification_status === 'rejected' && (
                <div className="form-group">
                  <label className="form-label">Rejection Reason</label>
                  <textarea className="form-textarea" value={verifyForm.rejection_reason || ''} onChange={e => setVerifyForm(f => ({ ...f, rejection_reason: e.target.value }))} placeholder="Explain why the document was rejected" />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerify}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}