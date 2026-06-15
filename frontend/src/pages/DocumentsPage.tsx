import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_documents, upload_document, update_document, delete_document, trigger_extraction, trigger_validation, list_pipelines } from '../api-client';
import type { DocumentResponse, DocumentListParams, DocumentUpdateRequest, PipelineResponse, DocumentType, DocumentStatus } from '../types';
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentListParams>({ search: searchParams.get('search') || '', status: (searchParams.get('status') as DocumentStatus) || undefined, document_type: (searchParams.get('document_type') as DocumentType) || undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DocumentResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadForm, setUploadForm] = useState<{ document_type: DocumentType; pipeline_config_id: string; metadata: string }>({ document_type: 'other', pipeline_config_id: '', metadata: '' });
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({});
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([list_documents(params), list_pipelines({ page_size: 100 })]);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setPipelines(pRes.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleUpload = async () => {
    if (!file) { showToast('Please select a file', 'error'); return; }
    setProcessing('upload');
    try {
      await upload_document(file, uploadForm.document_type, uploadForm.pipeline_config_id || undefined, uploadForm.metadata || undefined);
      showToast('Document uploaded successfully', 'success');
      setShowModal(false);
      setFile(null);
      setUploadForm({ document_type: 'other', pipeline_config_id: '', metadata: '' });
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setProcessing('edit');
    try {
      await update_document(editItem.id, editForm);
      showToast('Document updated', 'success');
      setEditItem(null);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try { await delete_document(id); showToast('Document deleted', 'success'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleExtract = async (id: string) => {
    setProcessing(id);
    try { await trigger_extraction(id); showToast('Extraction started', 'success'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleValidate = async (id: string) => {
    setProcessing(id);
    try { await trigger_validation(id); showToast('Validation started', 'success'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'document_type', header: 'Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}><span className="status-dot" />{String(v)}</span> },
    { key: 'extraction_confidence', header: 'Confidence', render: (v) => v !== null ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div className="confidence-bar"><div className={`confidence-fill ${Number(v) < 0.5 ? 'confidence-low' : Number(v) < 0.8 ? 'confidence-medium' : 'confidence-high'}`} style={{ width: `${Number(v) * 100}%` }} /></div>
        <span>{Math.round(Number(v) * 100)}%</span>
      </div>
    ) : <span style={{ color: 'var(--text-muted)' }}>-</span> },
    { key: 'file_size', header: 'Size', render: (v) => formatSize(Number(v)) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" title="View" onClick={() => navigate(`/documents/${row.id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="action-btn" title="Extract" disabled={processing === row.id} onClick={() => handleExtract(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></button>
        <button className="action-btn" title="Validate" disabled={processing === row.id} onClick={() => handleValidate(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></button>
        <button className="action-btn" title="Edit" onClick={() => { setEditItem(row); setEditForm({ document_type: row.document_type, metadata: row.metadata, extracted_data: row.extracted_data || undefined }); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1>Documents</h1>
        <p>Manage your uploaded documents for processing</p>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            Upload Document
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search documents..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DocumentStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="input select" value={filters.document_type || ''} onChange={e => setFilters({ ...filters, document_type: e.target.value as DocumentType || undefined, page: 1 })}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found. Upload a document to get started." />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {documents.length} of {total} documents</span>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">File</label>
                <div className="file-input-wrapper">
                  <input type="file" className="file-input" id="file-upload" onChange={e => setFile(e.target.files?.[0] || null)} />
                  <label htmlFor="file-upload" className="file-input-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span>Click to upload or drag and drop</span>
                    {file && <span className="file-name">{file.name}</span>}
                  </label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <select className="input select" value={uploadForm.document_type} onChange={e => setUploadForm({ ...uploadForm, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pipeline</label>
                <select className="input select" value={uploadForm.pipeline_config_id} onChange={e => setUploadForm({ ...uploadForm, pipeline_config_id: e.target.value })}>
                  <option value="">Select pipeline (optional)</option>
                  {pipelines.filter(p => p.status === 'active').map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Metadata (JSON)</label>
                <textarea className="input" placeholder='{"key": "value"}' value={uploadForm.metadata} onChange={e => setUploadForm({ ...uploadForm, metadata: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={processing === 'upload'}>{processing === 'upload' ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <select className="input select" value={editForm.document_type || ''} onChange={e => setEditForm({ ...editForm, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Metadata (JSON)</label>
                <textarea className="input" value={JSON.stringify(editForm.metadata || {}, null, 2)} onChange={e => { try { setEditForm({ ...editForm, metadata: JSON.parse(e.target.value) }); } catch {} }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={processing === 'edit'}>{processing === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}