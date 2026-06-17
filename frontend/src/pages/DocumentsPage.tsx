import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, list_students, update_document, delete_document } from '../api-client';
import type { DocumentResponse, DocumentListParams, StudentResponse, DocumentUpdate, DocumentStatus, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as DocumentStatus | null;
  const [filters, setFilters] = useState<DocumentListParams>({
    student_id: undefined,
    document_type: undefined,
    status: initialStatus || undefined,
    page: 1,
    page_size: 20
  });
  const [showViewModal, setShowViewModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const data = await list_documents(params);
      setDocuments(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadStudents = async () => {
    try {
      const data = await list_students({ page_size: 100 });
      setStudents(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadStudents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleApprove = async (doc: DocumentResponse) => {
    setSaving(true);
    try {
      const data: DocumentUpdate = { status: 'approved' };
      await update_document(doc.id, data);
      setToast('Document approved');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openReject = (doc: DocumentResponse) => {
    setSelectedDoc(doc);
    setRejectNotes('');
    setShowRejectModal(true);
  };
  const handleReject = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try {
      const data: DocumentUpdate = { status: 'rejected', review_notes: rejectNotes };
      await update_document(selectedDoc.id, data);
      setToast('Document rejected');
      setShowRejectModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      setToast('Document deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openView = (doc: DocumentResponse) => {
    setSelectedDoc(doc);
    setShowViewModal(true);
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openView(row)} title="View">👁️</button>
        {row.status === 'pending_review' && (
          <>
            <button className="btn btn-success btn-sm" onClick={() => handleApprove(row)} disabled={saving}>Approve</button>
            <button className="btn btn-danger btn-sm" onClick={() => openReject(row)}>Reject</button>
          </>
        )}
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents ({total})</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: (e.target.value || undefined) as DocumentType | undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value || undefined) as DocumentStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Error: {error}</div>}
      <div className="card">
        <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showViewModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Document Details</h3>
              <button className="modal-close" onClick={() => setShowViewModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">File Name</div><div className="detail-value">{selectedDoc.file_name}</div></div>
                <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value">{selectedDoc.document_type.replace(/_/g, ' ')}</div></div>
                <div className="detail-item"><div className="detail-label">Student</div><div className="detail-value">{selectedDoc.student_name}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${selectedDoc.status}`}>{selectedDoc.status.replace(/_/g, ' ')}</span></div></div>
                <div className="detail-item"><div className="detail-label">URL</div><div className="detail-value" style={{ wordBreak: 'break-all' }}>{selectedDoc.file_url}</div></div>
                <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{selectedDoc.notes || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Review Notes</div><div className="detail-value">{selectedDoc.review_notes || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(selectedDoc.created_at).toLocaleString()}</div></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Document</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Review Notes</label>
                <textarea className="form-textarea" value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} placeholder="Reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={saving}>{saving ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}