import { useState, useEffect } from 'react';
import { list_documents, list_students, create_document, update_document, delete_document, review_document } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentUpdate, DocumentReview, DocumentListParams, StudentResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS, REVIEW_DECISION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<DocumentResponse | null>(null);
  const [showReview, setShowReview] = useState<DocumentResponse | null>(null);
  const [form, setForm] = useState<DocumentCreate>({ student_id: '', document_type: 'government_id', file_name: '', file_url: '', file_size_bytes: 0 });
  const [editForm, setEditForm] = useState<DocumentUpdate>({});
  const [reviewForm, setReviewForm] = useState<DocumentReview>({ decision: 'approved' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (f: DocumentListParams) => {
    setLoading(true);
    try {
      const [res, st] = await Promise.all([list_documents(f), list_students({ page_size: 100 })]);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setStudents(st.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatSize = (b: number) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b/1024).toFixed(1)} KB` : `${(b/1048576).toFixed(1)} MB`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_document(form);
      setShowCreate(false);
      setForm({ student_id: '', document_type: 'government_id', file_name: '', file_url: '', file_size_bytes: 0 });
      loadData(filters);
      setToast('Document uploaded');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSaving(true);
    try {
      await update_document(showEdit.id, editForm);
      setShowEdit(null);
      loadData(filters);
      setToast('Document updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleReview = async () => {
    if (!showReview) return;
    setSaving(true);
    try {
      await review_document(showReview.id, reviewForm);
      setShowReview(null);
      setReviewForm({ decision: 'approved' });
      loadData(filters);
      setToast('Document reviewed');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      loadData(filters);
      setToast('Document deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (d: DocumentResponse) => { setShowEdit(d); setEditForm({ document_type: d.document_type, notes: d.notes }); };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name', render: (_, r) => <a href={r.file_url} target="_blank" rel="noopener noreferrer" className="link" onClick={e => e.stopPropagation()}>{r.file_name}</a> },
    { key: 'document_type', header: 'Type', render: (_, r) => r.document_type.replace('_', ' ') },
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: (_, r) => <span className={`pill pill-${r.status}`}>{r.status}</span> },
    { key: 'file_size_bytes', header: 'Size', render: (_, r) => formatSize(r.file_size_bytes) },
    { key: 'created_at', header: 'Uploaded', render: (_, r) => formatDate(r.created_at) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        {r.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => { setShowReview(r); setReviewForm({ decision: 'approved' }); }}>Review</button>}
        <button className="icon-btn" onClick={() => openEdit(r)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Upload Document</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
        <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentListParams['document_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DocumentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Upload Document</span><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Student <span className="required">*</span></label><select className="form-select" value={form.student_id} onChange={e => setForm(f => ({ ...f, student_id: e.target.value }))}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input className="form-input" value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL <span className="required">*</span></label><input className="form-input" value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes) <span className="required">*</span></label><input className="form-input" type="number" value={form.file_size_bytes} onChange={e => setForm(f => ({ ...f, file_size_bytes: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">MIME Type</label><input className="form-input" value={form.mime_type || ''} onChange={e => setForm(f => ({ ...f, mime_type: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.student_id || !form.file_name || !form.file_url}>{saving ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Document</span><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type</label><select className="form-select" value={editForm.document_type || ''} onChange={e => setEditForm(f => ({ ...f, document_type: e.target.value as DocumentUpdate['document_type'] }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showReview && (
        <div className="modal-overlay" onClick={() => setShowReview(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Review Document</span><button className="modal-close" onClick={() => setShowReview(null)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Reviewing: <strong>{showReview.file_name}</strong></p>
              <div className="form-group"><label className="form-label">Decision <span className="required">*</span></label><select className="form-select" value={reviewForm.decision} onChange={e => setReviewForm(f => ({ ...f, decision: e.target.value as DocumentReview['decision'] }))}>{REVIEW_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={reviewForm.reviewer_notes || ''} onChange={e => setReviewForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowReview(null)}>Cancel</button><button className="btn btn-primary" onClick={handleReview} disabled={saving}>{saving ? 'Submitting...' : 'Submit Review'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}