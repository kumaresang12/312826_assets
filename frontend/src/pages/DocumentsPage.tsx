import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_documents, create_document, delete_document, list_claims } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentListParams, ClaimResponse, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', document_type: 'photo', file_url: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const [data, claimsData] = await Promise.all([list_documents(params), list_claims({ page_size: 100 })]);
      setDocuments(data.items);
      setTotalPages(data.total_pages);
      setClaims(claimsData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });

  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className="pill">{String(v).replace('_', ' ')}</span> },
    { key: 'file_size', header: 'Size', render: v => v ? `${Math.round(Number(v) / 1024)} KB` : '-' },
    { key: 'created_at', header: 'Uploaded', render: v => formatDateTime(String(v)) },
  ];

  const openCreate = () => {
    setForm({ claim_id: claims[0]?.id || '', file_name: '', document_type: 'photo', file_url: '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_document(form);
      setDocuments(prev => [created, ...prev]);
      setShowModal(false);
      setToast('Document added');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: DocumentResponse) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(item.id);
      setDocuments(prev => prev.filter(d => d.id !== item.id));
      setToast('Document deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Document</button>
      </div>
      <div className="filters">
        <select className="filter-input" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <input className="filter-input" placeholder="Claim ID..." value={filters.claim_id || ''} onChange={e => setFilters(f => ({ ...f, claim_id: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={documents} columns={columns} actions={row => (
            <div className="action-btns">
              <a href={row.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">View</a>
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Claim</label><select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>{claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" value={form.file_size || ''} onChange={e => setForm(f => ({ ...f, file_size: parseInt(e.target.value) || undefined }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}