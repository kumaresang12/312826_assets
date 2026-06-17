import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, list_students, update_document, delete_document } from '../api-client';
import type { DocumentResponse, DocumentListParams, DocumentStatus, DocumentType, StudentResponse } from '../types';
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentListParams>({ status: searchParams.get('status') as DocumentStatus || undefined, page: 1, page_size: 20 });
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingDoc, setRejectingDoc] = useState<DocumentResponse | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const [docsRes, studentsRes] = await Promise.all([list_documents(filters), list_students({ page_size: 100 })]);
      setDocuments(docsRes.items);
      setTotal(docsRes.total);
      setPage(docsRes.page);
      setTotalPages(docsRes.total_pages);
      setStudents(studentsRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  };
  const handleApprove = async (doc: DocumentResponse) => {
    setSubmitting(doc.id);
    try {
      await update_document(doc.id, { status: 'approved' });
      showToast('Document approved', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(null);
    }
  };
  const openRejectModal = (doc: DocumentResponse) => {
    setRejectingDoc(doc);
    setRejectNotes('');
    setShowRejectModal(true);
  };
  const handleReject = async () => {
    if (!rejectingDoc) return;
    setSubmitting(rejectingDoc.id);
    try {
      await update_document(rejectingDoc.id, { status: 'rejected', reviewer_notes: rejectNotes || null });
      showToast('Document rejected', 'success');
      setShowRejectModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(null);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      showToast('Document deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: DocumentStatus) => {
    const colors: Record<DocumentStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getTypePill = (type: DocumentType) => {
    const colors: Record<DocumentType, string> = { id_card: 'pill-blue', transcript: 'pill-purple', vaccination_record: 'pill-teal', consent_form: 'pill-orange', other: 'pill-gray' };
    return <span className={`pill ${colors[type]}`}>{type.replace('_', ' ')}</span>;
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => getTypePill(v as DocumentType) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as DocumentStatus) },
    { key: 'student_id', header: 'Student', render: (v) => getStudentName(v as string) },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as DocumentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.document_type || ''} onChange={(e) => setFilters(f => ({ ...f, document_type: e.target.value as DocumentType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading documents...</div> : (
          <>
            <DataTable data={documents} columns={columns} actions={(row) => (
              <>
                {row.status === 'pending' && (
                  <>
                    <button className="btn-icon success" onClick={() => handleApprove(row)} disabled={submitting === row.id} title="Approve">✅</button>
                    <button className="btn-icon danger" onClick={() => openRejectModal(row)} disabled={submitting === row.id} title="Reject">❌</button>
                  </>
                )}
                <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {documents.length} of {total} documents</span>
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Document</h2>
              <button className="btn-icon" onClick={() => setShowRejectModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Notes</label>
                <textarea className="form-textarea" value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} placeholder="Reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting !== null}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}