import { useState, useEffect } from 'react';
import { list_documents, delete_document, verify_document } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { Document, DocumentListParams, DocumentVerificationRequest, DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<Document | null>(null);
  const [verifyData, setVerifyData] = useState<DocumentVerificationRequest>({ status: 'verified', verified_by: '', verification_notes: '' });
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleVerify = async () => {
    if (!verifyingDoc) return;
    try {
      await verify_document(verifyingDoc.id, verifyData);
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      loadData(filters);
      showToast('Document verified');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      loadData(filters);
      showToast('Document deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const openVerifyModal = (doc: Document) => {
    setVerifyingDoc(doc);
    setVerifyData({ status: 'verified', verified_by: '', verification_notes: '' });
    setShowVerifyModal(true);
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Uploaded', render: (v) => formatDate(String(v)) },
    { key: 'verified_by', header: 'Verified By', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {row.status === 'pending' && (
          <button className="icon-btn" title="Verify" onClick={() => openVerifyModal(row)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </button>
        )}
        <button className="icon-btn" title="Delete" onClick={() => handleDelete(row.id)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="filters-bar">
        <div className="filter-group"><label>Document Type</label><select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as typeof filters.document_type || undefined, page: 1 }))}><option value="">All</option>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
        <div className="filter-group"><label>Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined, page: 1 }))}><option value="">All</option>{DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : documents.length === 0 ? (
          <div className="empty-state"><h3>No documents found</h3><p>Documents will appear here when uploaded to borrower profiles or applications</p></div>
        ) : (
          <>
            <DataTable data={documents} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {documents.length} of {total} documents</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Verify Document</span><button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Document: <strong>{verifyingDoc.file_name}</strong></p>
              <div className="form-group"><label>Status <span className="required">*</span></label><select className="form-select" value={verifyData.status} onChange={e => setVerifyData(d => ({ ...d, status: e.target.value as typeof verifyData.status }))}>{VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Verified By <span className="required">*</span></label><input className="form-input" value={verifyData.verified_by} onChange={e => setVerifyData(d => ({ ...d, verified_by: e.target.value }))} /></div>
              <div className="form-group"><label>Notes</label><textarea className="form-textarea" value={verifyData.verification_notes || ''} onChange={e => setVerifyData(d => ({ ...d, verification_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify}>Verify</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}