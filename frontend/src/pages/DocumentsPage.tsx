import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, delete_document, verify_document } from '../api-client';
import type { DocumentResponse, DocumentListParams, DocumentVerification, DocumentType, VerificationStatus, VerificationAction } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS, VERIFICATION_ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({
    student_id: '',
    document_type: undefined,
    verification_status: (searchParams.get('verification_status') as VerificationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<DocumentResponse | null>(null);
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ verification_status: 'verified' });
  const [submitting, setSubmitting] = useState(false);
  const loadDocuments = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleDelete = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document ${doc.file_name}?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadDocuments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openVerifyModal = (doc: DocumentResponse) => {
    setVerifyingDoc(doc);
    setVerifyForm({ verification_status: 'verified' });
    setShowVerifyModal(true);
  };
  const handleVerify = async () => {
    if (!verifyingDoc) return;
    setSubmitting(true);
    try {
      await verify_document(verifyingDoc.id, verifyForm);
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      setToast('Document verification updated');
      loadDocuments(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'student_id', header: 'Student ID', render: (v) => String(v).substring(0, 8) + '...' },
    { key: 'verification_status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'file_size_bytes', header: 'Size', render: (v) => v ? `${(Number(v) / 1024).toFixed(1)} KB` : '-' },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openVerifyModal(row)}>Verify</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Filter by Student ID..." value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value, page: 1 }))} />
        <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentType || undefined, page: 1 }))}>
          <option value="">All Document Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: e.target.value as VerificationStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">Error: {error}</div> : (
          <>
            <DataTable data={documents} columns={columns} />
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', padding: '0.5rem 0' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Showing {documents.length} of {total}</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0.25rem 0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>File: <strong>{verifyingDoc.file_name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Verification Status</label>
                <select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as VerificationAction }))}>
                  {VERIFICATION_ACTION_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              {verifyForm.verification_status === 'rejected' && (
                <div className="form-group">
                  <label className="form-label required">Rejection Reason</label>
                  <textarea className="form-textarea" value={verifyForm.rejection_reason || ''} onChange={e => setVerifyForm(f => ({ ...f, rejection_reason: e.target.value || null }))}></textarea>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Reviewer Notes</label>
                <textarea className="form-textarea" value={verifyForm.reviewer_notes || ''} onChange={e => setVerifyForm(f => ({ ...f, reviewer_notes: e.target.value || null }))}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerify} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}