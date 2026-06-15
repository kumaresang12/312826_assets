import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_documents, create_document, update_document, delete_document, process_document, get_document } from '../api-client';
import type { DocumentResponse, DocumentCreateRequest, DocumentUpdateRequest, DocumentListParams } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_SOURCE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
export default function DocumentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentResponse | null>(null);
  const [detailDoc, setDetailDoc] = useState<DocumentResponse | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') as DocumentListParams['status'] || undefined,
    document_type: searchParams.get('document_type') as DocumentListParams['document_type'] || undefined,
    source: searchParams.get('source') as DocumentListParams['source'] || undefined,
    page: 1,
    page_size: 20,
  });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [form, setForm] = useState<DocumentCreateRequest>({
    filename: '',
    content_base64: '',
    document_type: 'other',
    source: 'upload',
    metadata: null,
  });
  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await list_documents(filters);
      setDocuments(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (docId: string) => {
    try {
      const doc = await get_document(docId);
      setDetailDoc(doc);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailDoc(null);
      loadDocuments();
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        setForm({ ...form, filename: file.name, content_base64: base64 });
      };
      reader.readAsDataURL(file);
    }
  };
  const handleCreate = async () => {
    try {
      const doc = await create_document(form);
      setDocuments([doc, ...documents]);
      setShowModal(false);
      setForm({ filename: '', content_base64: '', document_type: 'other', source: 'upload', metadata: null });
      showToast('Document uploaded successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      const updateData: DocumentUpdateRequest = {
        filename: form.filename,
        document_type: form.document_type,
        metadata: form.metadata,
      };
      const updated = await update_document(editingDoc.id, updateData);
      setDocuments(documents.map((d) => (d.id === updated.id ? updated : d)));
      setEditingDoc(null);
      setShowModal(false);
      showToast('Document updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (docId: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(docId);
      setDocuments(documents.filter((d) => d.id !== docId));
      if (detailDoc?.id === docId) {
        navigate('/documents');
      }
      showToast('Document deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleProcess = async (docId: string) => {
    setProcessing(docId);
    try {
      const exec = await process_document(docId);
      showToast(`Processing started - Execution ID: ${exec.id}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setProcessing(null);
    }
  };
  const openEdit = (doc: DocumentResponse) => {
    setEditingDoc(doc);
    setForm({
      filename: doc.filename,
      content_base64: '',
      document_type: doc.document_type,
      source: doc.source,
      metadata: doc.metadata,
    });
    setShowModal(true);
  };
  const openCreate = () => {
    setEditingDoc(null);
    setForm({ filename: '', content_base64: '', document_type: 'other', source: 'upload', metadata: null });
    setShowModal(true);
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { key: 'document_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'source', header: 'Source', render: (v) => <span className="pill pill-other">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'file_size_bytes', header: 'Size', render: (v) => `${((v as number) / 1024).toFixed(1)} KB` },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleProcess(row.id)}
            disabled={processing === row.id}
          >
            {processing === row.id ? '⏳' : '▶️'}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (detailDoc) {
    return (
      <div>
        <button className="back-link" onClick={() => navigate('/documents')}>← Back to Documents</button>
        <div className="page-header">
          <div>
            <h1 className="page-title">{detailDoc.filename}</h1>
            <p className="page-subtitle">Document Details</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-primary" onClick={() => handleProcess(detailDoc.id)} disabled={processing === detailDoc.id}>
              {processing === detailDoc.id ? 'Processing...' : '▶️ Process'}
            </button>
            <button className="btn btn-secondary" onClick={() => openEdit(detailDoc)}>✏️ Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(detailDoc.id)}>🗑️ Delete</button>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-row">
              <span className="detail-label">ID</span>
              <span className="detail-value">{detailDoc.id}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Filename</span>
              <span className="detail-value">{detailDoc.filename}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Type</span>
              <span className="detail-value"><span className={`pill pill-${detailDoc.document_type}`}>{detailDoc.document_type}</span></span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Source</span>
              <span className="detail-value">{detailDoc.source}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Status</span>
              <span className="detail-value"><span className={`pill pill-${detailDoc.status}`}>{detailDoc.status}</span></span>
            </div>
            <div className="detail-row">
              <span className="detail-label">File Size</span>
              <span className="detail-value">{(detailDoc.file_size_bytes / 1024).toFixed(1)} KB</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">MIME Type</span>
              <span className="detail-value">{detailDoc.mime_type}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Created</span>
              <span className="detail-value">{new Date(detailDoc.created_at).toLocaleString()}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Updated</span>
              <span className="detail-value">{new Date(detailDoc.updated_at).toLocaleString()}</span>
            </div>
            {detailDoc.error_message && (
              <div className="detail-row">
                <span className="detail-label">Error</span>
                <span className="detail-value" style={{ color: 'var(--accent-red)' }}>{detailDoc.error_message}</span>
              </div>
            )}
            {detailDoc.metadata && (
              <div className="detail-row">
                <span className="detail-label">Metadata</span>
                <pre className="json-preview">{JSON.stringify(detailDoc.metadata, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Document</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Filename</label>
                  <input className="input" value={form.filename} onChange={(e) => setForm({ ...form, filename: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select className="select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as typeof form.document_type })}>
                    {DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">Manage your documents for processing</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Upload Document</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input
              className="input search-input"
              placeholder="Search documents..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            />
            <select
              className="select filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as DocumentListParams['status'] || undefined, page: 1 })}
            >
              <option value="">All Status</option>
              {DOCUMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              className="select filter-select"
              value={filters.document_type || ''}
              onChange={(e) => setFilters({ ...filters, document_type: e.target.value as DocumentListParams['document_type'] || undefined, page: 1 })}
            >
              <option value="">All Types</option>
              {DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select
              className="select filter-select"
              value={filters.source || ''}
              onChange={(e) => setFilters({ ...filters, source: e.target.value as DocumentListParams['source'] || undefined, page: 1 })}
            >
              <option value="">All Sources</option>
              {DOCUMENT_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <DataTable
            data={documents}
            columns={columns}
            loading={loading}
            onRowClick={(row) => navigate(`/documents/${row.id}`)}
          />
          {meta.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">
                Showing {(meta.page - 1) * meta.page_size + 1} - {Math.min(meta.page * meta.page_size, meta.total_items)} of {meta.total_items}
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={meta.page === 1}
                  onClick={() => setFilters({ ...filters, page: meta.page - 1 })}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={meta.page === meta.total_pages}
                  onClick={() => setFilters({ ...filters, page: meta.page + 1 })}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDoc ? 'Edit Document' : 'Upload Document'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editingDoc && (
                <div className="form-group">
                  <label className="form-label required">File</label>
                  <input type="file" className="input" onChange={handleFileChange} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Filename</label>
                <input className="input" value={form.filename} onChange={(e) => setForm({ ...form, filename: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="select" value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as typeof form.document_type })}>
                  {DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              {!editingDoc && (
                <div className="form-group">
                  <label className="form-label">Source</label>
                  <select className="select" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as typeof form.source })}>
                    {DOCUMENT_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingDoc ? handleUpdate : handleCreate} disabled={!form.filename || (!editingDoc && !form.content_base64)}>
                {editingDoc ? 'Save' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}