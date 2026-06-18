import { useState, useEffect } from 'react';
import { list_documents, upload_document, delete_document, list_applications } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DocumentResponse, DocumentCreate, DocumentListParams, DocumentType, ApplicationResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DocumentCreate>({ application_id: '', document_type: 'income_verification', file_name: '', file_url: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DocumentListParams, pg: number) => {
    setLoading(true);
    try {
      const [docsRes, appsRes] = await Promise.all([
        list_documents({ ...params, page: pg, page_size: pageSize }),
        list_applications({ page_size: 100 })
      ]);
      setDocuments(docsRes.items);
      setTotal(docsRes.total);
      setApplications(appsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters, page); }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof DocumentListParams, value: string) => {
    const newFilters = { ...filters };
    if (value === '' || value === 'all') {
      delete newFilters[key];
    } else {
      (newFilters as Record<string, unknown>)[key] = value;
    }
    setFilters(newFilters);
    setPage(1);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await upload_document(form);
      setToast({ message: 'Document uploaded', type: 'success' });
      setShowModal(false);
      setForm({ application_id: '', document_type: 'income_verification', file_name: '', file_url: '' });
      loadData(filters, page);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete ${doc.file_name}?`)) return;
    try {
      await delete_document(doc.id);
      setToast({ message: 'Document deleted', type: 'success' });
      loadData(filters, page);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const getDocTypePill = (type: string) => {
    const colors: Record<string, string> = { income_verification: 'pill-blue', id_document: 'pill-purple', bank_statement: 'pill-teal', promissory_note: 'pill-indigo', disclosure: 'pill-slate' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  const getAppNumber = (appId: string) => {
    const app = applications.find(a => a.id === appId);
    return app ? app.application_number : appId.slice(0, 8);
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => getDocTypePill(v as string) },
    { key: 'application_id', header: 'Application', render: (v) => getAppNumber(v as string) },
    { key: 'file_size_bytes', header: 'Size', render: (v) => v ? `${((v as number) / 1024).toFixed(1)} KB` : '-' },
    { key: 'verified', header: 'Verified', render: (v) => v ? <span className="verified-badge">✓ Verified</span> : <span style={{ color: 'var(--text-muted)' }}>—</span> },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Upload Document</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Application</label>
            <select className="filter-select" value={filters.application_id || ''} onChange={(e) => handleFilterChange('application_id', e.target.value)}>
              <option value="">All Applications</option>
              {applications.map(a => <option key={a.id} value={a.id}>{a.application_number}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Document Type</label>
            <select className="filter-select" value={filters.document_type || 'all'} onChange={(e) => handleFilterChange('document_type', e.target.value)}>
              <option value="all">All Types</option>
              {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-title">No documents found</div>
            <p>Upload documents to get started.</p>
          </div>
        ) : (
          <>
            <DataTable data={documents} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, total)} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page * pageSize >= total} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Application <span className="required">*</span></label>
                <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.application_number} - {a.applicant_first_name} {a.applicant_last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input className="form-input" value={form.file_name} onChange={(e) => setForm({ ...form, file_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">File URL <span className="required">*</span></label>
                <input className="form-input" value={form.file_url} onChange={(e) => setForm({ ...form, file_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}