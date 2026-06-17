import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_documents, create_document, delete_document, list_claims } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentListParams, ClaimResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', document_type: 'other', file_url: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const [docsRes, claimsRes] = await Promise.all([
        list_documents(params),
        list_claims({ page_size: 100 })
      ]);
      setDocuments(docsRes.items);
      setTotal(docsRes.total);
      setTotalPages(docsRes.total_pages);
      setClaims(claimsRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_document(form);
      setShowCreate(false);
      setForm({ claim_id: '', file_name: '', document_type: 'other', file_url: '' });
      setToast('Document uploaded');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      setToast('Document deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatSize = (s: number | null) => s ? `${(s / 1024).toFixed(1)} KB` : '-';
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => (v as string).replace('_', ' ') },
    { key: 'file_size', header: 'Size', render: v => formatSize(v as number | null) },
    { key: 'description', header: 'Description', render: v => (v as string) || '-' },
    { key: 'uploaded_by_name', header: 'Uploaded By', render: v => (v as string) || '-' },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Upload Document</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentListParams['document_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={documents} columns={columns} actions={row => (
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Upload Document</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>
                <option value="">Select...</option>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">File Name</label>
              <input className="form-input" value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Document Type</label>
              <select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as typeof form.document_type }))}>
                {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">File URL</label>
              <input className="form-input" value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">File Size (bytes)</label>
              <input type="number" className="form-input" value={form.file_size || ''} onChange={e => setForm(f => ({ ...f, file_size: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-group"><label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.claim_id || !form.file_name || !form.file_url} onClick={handleCreate}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}