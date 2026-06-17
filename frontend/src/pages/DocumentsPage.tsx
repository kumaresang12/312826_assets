import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, update_document, delete_document, list_students } from '../api-client';
import type { DocumentResponse, DocumentListParams, DocumentStatus, DocumentType, StudentResponse } from '../types';
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({
    status: (searchParams.get('status') as DocumentStatus) || undefined,
    document_type: undefined,
    page: 1,
    page_size: 20
  });
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailDoc, setDetailDoc] = useState<DocumentResponse | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const res = await list_students({ page_size: 100 });
        setStudents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadStudents();
  }, []);

  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const getStudentName = (studentId: string) => {
    const s = students.find(st => st.id === studentId);
    return s ? `${s.first_name} ${s.last_name}` : studentId.slice(0, 8) + '...';
  };

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await update_document(id, { status: 'approved' });
      setToast('Document approved');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const openReject = (id: string) => {
    setRejectId(id);
    setRejectNotes('');
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectId) return;
    setActionLoading(rejectId);
    try {
      await update_document(rejectId, { status: 'rejected', reviewer_notes: rejectNotes || null });
      setToast('Document rejected');
      setShowRejectModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      setToast('Document deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openDetail = (doc: DocumentResponse) => {
    setDetailDoc(doc);
    setShowDetailModal(true);
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className={`badge badge-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'student_id', header: 'Student', render: v => getStudentName(String(v)) },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => openDetail(row)} title="View">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        {row.status === 'pending' || row.status === 'under_review' ? (
          <>
            <button className="btn btn-success btn-sm" onClick={() => handleApprove(row.id)} disabled={actionLoading === row.id}>
              {actionLoading === row.id ? '...' : 'Approve'}
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => openReject(row.id)} disabled={actionLoading === row.id}>Reject</button>
          </>
        ) : null}
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Documents</h1></div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DocumentStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentType || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<DocumentResponse> data={documents} columns={columns} keyField="id" />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Document</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Reviewer Notes</label>
                <textarea className="form-textarea" value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} placeholder="Reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={actionLoading !== null}>{actionLoading ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && detailDoc && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Document Details</h2>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><label>File Name</label><p>{detailDoc.file_name}</p></div>
                <div className="detail-item"><label>Type</label><p><span className={`badge badge-${detailDoc.document_type}`}>{detailDoc.document_type.replace('_', ' ')}</span></p></div>
                <div className="detail-item"><label>Status</label><p><span className={`pill pill-${detailDoc.status}`}>{detailDoc.status.replace('_', ' ')}</span></p></div>
                <div className="detail-item"><label>File Size</label><p>{detailDoc.file_size_bytes ? `${(detailDoc.file_size_bytes / 1024).toFixed(1)} KB` : '-'}</p></div>
                <div className="detail-item"><label>Student</label><p>{getStudentName(detailDoc.student_id)}</p></div>
                <div className="detail-item"><label>Uploaded</label><p>{new Date(detailDoc.created_at).toLocaleString()}</p></div>
              </div>
              {detailDoc.notes && <div className="detail-item" style={{ marginTop: '1rem' }}><label>Notes</label><p>{detailDoc.notes}</p></div>}
              {detailDoc.reviewer_notes && <div className="detail-item" style={{ marginTop: '1rem' }}><label>Reviewer Notes</label><p>{detailDoc.reviewer_notes}</p></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}