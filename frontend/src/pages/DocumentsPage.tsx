import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_documents, upload_document, delete_document, replace_document } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentUpdate, DocumentType, DocumentStatus, ContentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string { return new Date(dateStr).toLocaleDateString('en-IN'); }
function formatSize(bytes: number): string { if (bytes < 1024) return bytes + ' B'; if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'; return (bytes / (1024 * 1024)).toFixed(1) + ' MB'; }
function getStatusPill(status: DocumentStatus): string { const map: Record<DocumentStatus, string> = { pending: 'pill-gray', uploaded: 'pill-blue', verified: 'pill-green', rejected: 'pill-red' }; return map[status]; }
export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ status?: DocumentStatus; document_type?: DocumentType }>({});
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState<{ document_type: DocumentType; file: File | null }>({ document_type: 'pan_card', file: null });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const loadDocs = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await list_documents({ application_id: id, ...filters });
      setDocs(res.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadDocs(); }, [id, filters]);
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadForm(prev => ({ ...prev, file }));
  };
  const handleUpload = async () => {
    if (!id || !uploadForm.file) return;
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const data: DocumentCreate = {
          application_id: id,
          document_type: uploadForm.document_type,
          file_name: uploadForm.file!.name,
          file_size: uploadForm.file!.size,
          content_type: uploadForm.file!.type as ContentType,
          file_data: base64
        };
        await upload_document(data);
        setShowUpload(false);
        setUploadForm({ document_type: 'pan_card', file: null });
        setToast('Document uploaded');
        loadDocs();
      };
      reader.readAsDataURL(uploadForm.file);
    } catch (e) { setToast((e as Error).message); }
    finally { setUploading(false); }
  };
  const handleDelete = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try { await delete_document(docId); setToast('Document deleted'); loadDocs(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleReplace = async (docId: string, file: File) => {
    setReplacing(docId);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const data: DocumentUpdate = { file_name: file.name, file_size: file.size, content_type: file.type as ContentType, file_data: base64 };
        await replace_document(docId, data);
        setToast('Document replaced');
        loadDocs();
      };
      reader.readAsDataURL(file);
    } catch (e) { setToast((e as Error).message); }
    finally { setReplacing(null); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<DocumentResponse>[] = [
    { key: 'document_type', header: 'Document Type', render: v => String(v).replace(/_/g, ' ') },
    { key: 'file_name', header: 'File Name' },
    { key: 'file_size', header: 'Size', render: v => formatSize(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as DocumentStatus)}`}>{String(v)}</span> },
    { key: 'uploaded_at', header: 'Uploaded', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.download_url && <button className="icon-btn" title="Preview" onClick={() => setPreviewUrl(row.download_url)}>👁</button>}
        <label className="icon-btn" title="Replace" style={{ cursor: replacing === row.id ? 'wait' : 'pointer' }}>
          🔄<input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={e => { const f = e.target.files?.[0]; if (f) handleReplace(row.id, f); }} />
        </label>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/applications/${id}`)}>← Back</button>
          <h1 className="page-title">Documents</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowUpload(true)}>Upload Document</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.document_type || ''} onChange={e => setFilters({ ...filters, document_type: e.target.value as DocumentType || undefined })}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DocumentStatus || undefined })}>
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-text">{error}</div> : (
          <DataTable data={docs} columns={columns} emptyMessage="No documents uploaded yet." />
        )}
      </div>
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Upload Document</h3><button className="modal-close" onClick={() => setShowUpload(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="select" value={uploadForm.document_type} onChange={e => setUploadForm(prev => ({ ...prev, document_type: e.target.value as DocumentType }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File <span className="required">*</span></label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileSelect} className="input" />
                <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Max 5MB. PDF, JPG, or PNG only.</span>
              </div>
              {uploadForm.file && <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>Selected: {uploadForm.file.name} ({formatSize(uploadForm.file.size)})</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={!uploadForm.file || uploading}>{uploading ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {previewUrl && (
        <div className="modal-overlay" onClick={() => setPreviewUrl(null)}>
          <div className="modal" style={{ maxWidth: '800px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Document Preview</h3><button className="modal-close" onClick={() => setPreviewUrl(null)}>×</button></div>
            <div className="modal-body"><iframe src={previewUrl} style={{ width: '100%', height: '500px', border: 'none' }} title="Document Preview" /></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}