import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, list_students, update_document } from '../api-client';
import type { Document, DocumentListParams, DocumentUpdate, Student, DocumentType, VerificationStatus } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentListParams>({
    verification_status: (searchParams.get('verification_status') as VerificationStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [verifyForm, setVerifyForm] = useState<DocumentUpdate>({ verification_status: 'verified', verified_by: '', rejection_reason: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadDocuments = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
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
      console.error(e);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);

  const openVerifyModal = (doc: Document) => {
    setSelectedDoc(doc);
    setVerifyForm({ verification_status: 'verified', verified_by: '', rejection_reason: null });
    setShowVerifyModal(true);
  };

  const handleVerify = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try {
      await update_document(selectedDoc.id, verifyForm);
      showToast('Document updated', 'success');
      setShowVerifyModal(false);
      setSelectedDoc(null);
      loadDocuments(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : studentId;
  };

  const columns: Column<Document>[] = [
    {
      key: 'file_name',
      header: 'File Name',
      render: (_, row) => <a href={row.file_url} target="_blank" rel="noopener noreferrer" className="link">{row.file_name}</a>
    },
    {
      key: 'document_type',
      header: 'Type',
      render: v => String(v).replace(/_/g, ' ')
    },
    {
      key: 'student_id',
      header: 'Student',
      render: v => getStudentName(String(v))
    },
    {
      key: 'verification_status',
      header: 'Status',
      render: (_, row) => (
        <span className={`pill pill-${row.verification_status}`} style={{ cursor: 'pointer' }} onClick={() => openVerifyModal(row)}>
          {row.verification_status}
        </span>
      )
    },
    {
      key: 'file_size_bytes',
      header: 'Size',
      render: v => `${(Number(v) / 1024).toFixed(1)} KB`
    },
    {
      key: 'created_at',
      header: 'Uploaded',
      render: v => new Date(String(v)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-primary" onClick={() => openVerifyModal(row)}>Verify</button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: (e.target.value as DocumentType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: (e.target.value as VerificationStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading documents...</div>
        ) : (
          <>
            <DataTable data={documents} columns={columns} keyExtractor={d => d.id} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showVerifyModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Document: <strong>{selectedDoc.file_name}</strong></p>
              <div className="form-group">
                <label className="form-label">Verification Status <span className="required">*</span></label>
                <select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as VerificationStatus }))}>
                  {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {verifyForm.verification_status === 'rejected' && (
                <div className="form-group">
                  <label className="form-label">Rejection Reason</label>
                  <textarea className="form-textarea" value={verifyForm.rejection_reason || ''} onChange={e => setVerifyForm(f => ({ ...f, rejection_reason: e.target.value || null }))} placeholder="Reason for rejection..." />
                </div>
              )}
              {verifyForm.verification_status === 'verified' && (
                <div className="form-group">
                  <label className="form-label">Verified By <span className="required">*</span></label>
                  <input className="form-input" value={verifyForm.verified_by || ''} onChange={e => setVerifyForm(f => ({ ...f, verified_by: e.target.value }))} placeholder="Your name" />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerify} disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}