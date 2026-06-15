import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_documents, upload_document, update_document, delete_document, extract_document, list_agents, list_configurations } from '../api-client';
import type { DocumentResponse, DocumentCreateRequest, DocumentUpdateRequest, DocumentListParams, ExtractionOptionsRequest, AgentResponse, ConfigurationResponse } from '../types';
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<DocumentListParams>({ status: searchParams.get('status') as DocumentListParams['status'] || undefined, page: 1, page_size: 20 });
  const [showUpload, setShowUpload] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showExtract, setShowExtract] = useState(false);
  const [selected, setSelected] = useState<DocumentResponse | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [configs, setConfigs] = useState<ConfigurationResponse[]>([]);
  const [form, setForm] = useState<DocumentCreateRequest>({ filename: '', content_base64: '', document_type: 'invoice' });
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({});
  const [extractForm, setExtractForm] = useState<ExtractionOptionsRequest>({ priority: 'normal' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_documents(filters);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [a, c] = await Promise.all([list_agents({ status: 'active' }), list_configurations({ is_active: true })]);
        setAgents(a.items);
        setConfigs(c.items);
      } catch {}
    };
    loadOptions();
  }, []);
  const showToast = (type: string, message: string) => { setToast({ type, message }); setTimeout(() => setToast(null), 4000); };
  const handleUpload = async () => {
    if (!form.filename || !form.content_base64) return;
    setSubmitting(true);
    try {
      await upload_document(form);
      showToast('success', 'Document uploaded successfully');
      setShowUpload(false);
      setForm({ filename: '', content_base64: '', document_type: 'invoice' });
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setForm(f => ({ ...f, filename: file.name, content_base64: base64, mime_type: file.type }));
    };
    reader.readAsDataURL(file);
  };
  const handleEdit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await update_document(selected.id, editForm);
      showToast('success', 'Document updated');
      setShowEdit(false);
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete "${doc.filename}"?`)) return;
    try {
      await delete_document(doc.id);
      showToast('success', 'Document deleted');
      loadData();
    } catch (e) { showToast('error', (e as Error).message); }
  };
  const handleExtract = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await extract_document(selected.id, extractForm);
      showToast('success', 'Extraction job started');
      setShowExtract(false);
      navigate('/extraction-jobs');
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const openEdit = (doc: DocumentResponse) => {
    setSelected(doc);
    setEditForm({ filename: doc.filename, document_type: doc.document_type, metadata: doc.metadata });
    setShowEdit(true);
  };
  const openExtract = (doc: DocumentResponse) => {
    setSelected(doc);
    setExtractForm({ priority: 'normal' });
    setShowExtract(true);
  };
  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { key: 'document_type', header: 'Type', render: v => <span className="pill pill-info">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'file_size_bytes', header: 'Size', render: v => formatBytes(Number(v)) },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/documents/${row.id}`)} title="View">👁</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openExtract(row)} title="Extract">⚙️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">{total} documents total</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={loadData}>🔄</button>
          <button className="btn btn-primary" onClick={() => setShowUpload(true)}>+ Upload Document</button>
        </div>
      </div>
      <div className="filters-bar">
        <input type="text" className="input input-search" placeholder="Search documents..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
        <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DocumentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" value={filters.document_type || ''} onChange={e => setFilters(f => ({ ...f, document_type: e.target.value as DocumentListParams['document_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found. Upload your first document." onRowClick={row => navigate(`/documents/${row.id}`)} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page - 1 }))} disabled={page <= 1}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" onClick={() => setFilters(f => ({ ...f, page: page + 1 }))} disabled={page >= totalPages}>Next</button>
        </div>
      )}
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUpload(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">File<span className="required">*</span></label>
                <input type="file" className="form-input" onChange={handleFileChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Filename<span className="required">*</span></label>
                <input type="text" className="form-input" value={form.filename} onChange={e => setForm(f => ({ ...f, filename: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Document Type<span className="required">*</span></label>
                <select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as typeof form.document_type }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={submitting || !form.filename || !form.content_base64}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && selected && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Document</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Filename</label>
                <input type="text" className="form-input" value={editForm.filename || ''} onChange={e => setEditForm(f => ({ ...f, filename: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <select className="form-select" value={editForm.document_type || ''} onChange={e => setEditForm(f => ({ ...f, document_type: e.target.value as typeof editForm.document_type }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showExtract && selected && (
        <div className="modal-overlay" onClick={() => setShowExtract(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Extract Document</h3>
              <button className="modal-close" onClick={() => setShowExtract(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Agent</label>
                <select className="form-select" value={extractForm.agent_id || ''} onChange={e => setExtractForm(f => ({ ...f, agent_id: e.target.value || undefined }))}>
                  <option value="">Default Agent</option>
                  {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Configuration</label>
                <select className="form-select" value={extractForm.configuration_id || ''} onChange={e => setExtractForm(f => ({ ...f, configuration_id: e.target.value || undefined }))}>
                  <option value="">Default Configuration</option>
                  {configs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={extractForm.priority || 'normal'} onChange={e => setExtractForm(f => ({ ...f, priority: e.target.value as typeof extractForm.priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowExtract(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleExtract} disabled={submitting}>{submitting ? 'Starting...' : 'Start Extraction'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}