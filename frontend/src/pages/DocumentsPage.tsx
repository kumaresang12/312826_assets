import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, update_document, delete_document, validate_document } from '../api-client';
import type { DocumentResponse, DocumentUpdate, DocumentListParams } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const validationPillClass = (s: string) => {
  const map: Record<string, string> = { pending: 'pill-gray', processing: 'pill-blue', validated: 'pill-green', failed: 'pill-red', requires_review: 'pill-yellow' };
  return map[s] || 'pill-gray';
};
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [editForm, setEditForm] = useState<DocumentUpdate>({});
  const [filters, setFilters] = useState<DocumentListParams>({
    application_id: '',
    document_type: '',
    validation_status: searchParams.get('validation_status') || '',
  });
  const [validatingId, setValidatingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (f: DocumentListParams, p: number) => {
    setLoading(true);
    try {
      const data = await list_documents({ ...f, page: p, page_size: 20 });
      setDocs(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters, page); }, [filters, page]);
  const handleValidate = async (id: string) => {
    setValidatingId(id);
    try {
      await validate_document(id);
      setToast('Validation initiated');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setValidatingId(null); }
  };
  const handleEdit = (doc: DocumentResponse) => {
    setSelectedDoc(doc);
    setEditForm({
      validation_status: doc.validation_status,
      ocr_confidence_score: doc.ocr_confidence_score || undefined,
      validation_notes: doc.validation_notes || '',
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedDoc) return;
    setSubmitting(true);
    try {
      await update_document(selectedDoc.id, editForm);
      setShowEditModal(false);
      setToast('Document updated');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      setToast('Document deleted');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'application_id', header: 'Application', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'validation_status', header: 'Validation Status', render: (v) => <span className={`pill ${validationPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'ocr_confidence_score', header: 'Confidence %', render: (v) => v !== null ? `${(v as number).toFixed(0)}%` : '-' },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-secondary" onClick={() => loadData(filters, page)}>🔄 Refresh</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Application ID</label>
          <input className="filter-input" placeholder="UUID..." value={filters.application_id || ''} onChange={(e) => setFilters({ ...filters, application_id: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select className="filter-select" value={filters.document_type || ''} onChange={(e) => setFilters({ ...filters, document_type: e.target.value })}>
            <option value="">All</option>
            {DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Validation Status</label>
          <select className="filter-select" value={filters.validation_status || ''} onChange={(e) => setFilters({ ...filters, validation_status: e.target.value })}>
            <option value="">All</option>
            {VALIDATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? <div className="loading">Loading...</div> : (
            <DataTable<DocumentResponse>
              data={docs}
              columns={columns}
              actions={(r) => (
                <div className="actions-row">
                  <button className="btn btn-sm btn-secondary" disabled={validatingId === r.id} onClick={() => handleValidate(r.id)}>{validatingId === r.id ? 'Validating...' : 'Validate'}</button>
                  <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(r)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r.id)}>Delete</button>
                </div>
              )}
            />
          )}
        </div>
      </div>
      <div className="pagination">
        <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span className="pagination-info">Page {page} of {Math.ceil(total / 20) || 1}</span>
        <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {showEditModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Document</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Validation Status</label>
                <select className="form-select" value={editForm.validation_status || ''} onChange={(e) => setEditForm({ ...editForm, validation_status: e.target.value as DocumentUpdate['validation_status'] })}>
                  {VALIDATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Confidence Score</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.ocr_confidence_score || ''} onChange={(e) => setEditForm({ ...editForm, ocr_confidence_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Validation Notes</label>
                <textarea className="form-textarea" value={editForm.validation_notes || ''} onChange={(e) => setEditForm({ ...editForm, validation_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('updated') || toast.includes('deleted') || toast.includes('initiated') ? 'success' : 'error'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}