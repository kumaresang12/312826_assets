import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_documents, create_document, delete_document, verify_document, list_students } from '../api-client';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import type { DocumentResponse, DocumentListParams, DocumentCreate, DocumentVerification, StudentResponse, DocumentType, VerificationStatus } from '../types';
import { useSearchParams } from 'react-router-dom';
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DocumentListParams>({
    verification_status: (searchParams.get('verification_status') as VerificationStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyDoc, setVerifyDoc] = useState<DocumentResponse | null>(null);
  const [form, setForm] = useState<DocumentCreate>({ student_id: '', document_type: 'other', file_name: '', file_url: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ verification_status: 'verified' });
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadStudents = async () => {
    try {
      const res = await list_students({ page_size: 100 });
      setStudents(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadStudents(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_document(form);
      setShowModal(false);
      setForm({ student_id: '', document_type: 'other', file_name: '', file_url: '' });
      setToast('Document created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      setToast('Document deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleVerify = async () => {
    if (!verifyDoc) return;
    try {
      await verify_document(verifyDoc.id, verifyForm);
      setShowVerifyModal(false);
      setVerifyDoc(null);
      setToast('Document verified');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openVerify = (doc: DocumentResponse) => {
    setVerifyDoc(doc);
    setVerifyForm({ verification_status: 'verified', reviewer_notes: '' });
    setShowVerifyModal(true);
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'student_name', header: 'Student' },
    { key: 'verification_status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'file_size_bytes', header: 'Size', render: v => v ? `${Math.round(Number(v) / 1024)} KB` : '-' },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Document</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: (e.target.value as DocumentType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: (e.target.value as VerificationStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<DocumentResponse>
              data={documents}
              columns={columns}
              actions={row => (
                <>
                  {row.verification_status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => openVerify(row)}>Verify</button>}
                  <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            {documents.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {documents.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="form-group"><label className="form-label">Student <span className="required">*</span></label><select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}><option value="">Select student...</option>{students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input className="form-input" value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">File URL <span className="required">*</span></label><input className="form-input" value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" value={form.file_size_bytes || ''} onChange={e => setForm(f => ({ ...f, file_size_bytes: Number(e.target.value) || undefined }))} /></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Add</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Verify Document</h2><button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button></div>
            <p style={{ marginBottom: '1rem' }}>Document: <strong>{verifyDoc.file_name}</strong></p>
            <div className="form-group"><label className="form-label">Verification Status <span className="required">*</span></label><select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as 'verified' | 'rejected' }))}><option value="verified">Verified</option><option value="rejected">Rejected</option></select></div>
            <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={verifyForm.reviewer_notes || ''} onChange={e => setVerifyForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} /></div>
            <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify}>Submit</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}