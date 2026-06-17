import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_documents, create_document, update_document, delete_document, list_users } from '../api-client';
import type { Document, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentCategory, DocumentStatus, User } from '../types';
import { DOCUMENT_CATEGORY_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
export default function DocumentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({
    search: '',
    category: (searchParams.get('category') as DocumentCategory) || undefined,
    status: (searchParams.get('status') as DocumentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [form, setForm] = useState<DocumentCreate>({ title: '', file_name: '', file_url: '', file_size: 0, file_type: '', category: 'other', uploaded_by: '' });
  const [editForm, setEditForm] = useState<DocumentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadDocuments = async (params: DocumentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadDocuments(filters);
    loadUsers();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_document(form);
      setShowModal(false);
      setForm({ title: '', file_name: '', file_url: '', file_size: 0, file_type: '', category: 'other', uploaded_by: '' });
      setToast('Document uploaded successfully');
      loadDocuments(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingDoc) return;
    setSaving(true);
    try {
      await update_document(editingDoc.id, editForm);
      setEditingDoc(null);
      setToast('Document updated successfully');
      loadDocuments(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (doc: Document) => {
    if (!window.confirm(`Delete document "${doc.title}"?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted successfully');
      loadDocuments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (doc: Document, newStatus: DocumentStatus) => {
    try {
      await update_document(doc.id, { status: newStatus });
      setStatusDropdown(null);
      loadDocuments(filters);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (doc: Document) => {
    setEditingDoc(doc);
    setEditForm({ title: doc.title, description: doc.description, category: doc.category, status: doc.status });
  };
  const getCategoryPill = (cat: DocumentCategory) => {
    const classes: Record<DocumentCategory, string> = { report: 'pill-blue', contract: 'pill-purple', invoice: 'pill-green', policy: 'pill-orange', other: 'pill-gray' };
    return <span className={`pill ${classes[cat]}`}>{cat}</span>;
  };
  const getStatusPill = (doc: Document) => {
    const classes: Record<DocumentStatus, string> = { draft: 'pill-gray', pending_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return (
      <div className="status-dropdown">
        <span className={`pill ${classes[doc.status]}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === doc.id ? null : doc.id); }} style={{ cursor: 'pointer' }}>
          {doc.status.replace('_', ' ')}
        </span>
        {statusDropdown === doc.id && (
          <div className="status-dropdown-menu">
            {DOCUMENT_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(doc, s); }}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<Document>[] = [
    { key: 'title', header: 'Title' },
    { key: 'category', header: 'Category', render: (_, row) => getCategoryPill(row.category) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row) },
    { key: 'file_type', header: 'Type' },
    { key: 'file_size', header: 'Size', render: (v) => formatFileSize(Number(v)) },
    { key: 'uploader_name', header: 'Uploader' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/documents/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Upload Document</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search documents..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.category || ''} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as DocumentCategory || undefined, page: 1 }))}>
          <option value="">All Categories</option>
          {DOCUMENT_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as DocumentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DOCUMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📄</div>
            <p>No documents found</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Upload Document</button>
          </div>
        ) : (
          <>
            <DataTable data={documents} columns={columns} keyField="id" />
            <div className="pagination">
              <div className="pagination-info">Showing {documents.length} of {total} documents</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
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
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input type="text" className="form-input" value={form.file_name} onChange={(e) => setForm({ ...form, file_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input type="url" className="form-input" value={form.file_url} onChange={(e) => setForm({ ...form, file_url: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">File Size (bytes)</label>
                <input type="number" className="form-input" value={form.file_size} onChange={(e) => setForm({ ...form, file_size: Number(e.target.value) })} required min={0} />
              </div>
              <div className="form-group">
                <label className="form-label required">File Type</label>
                <input type="text" className="form-input" value={form.file_type} onChange={(e) => setForm({ ...form, file_type: e.target.value })} placeholder="e.g. pdf, docx" required />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as DocumentCategory })}>
                  {DOCUMENT_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Uploaded By</label>
                <select className="form-select" value={form.uploaded_by} onChange={(e) => setForm({ ...form, uploaded_by: e.target.value })}>
                  <option value="">Select user...</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.title || !form.file_name || !form.file_url || !form.uploaded_by}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {editingDoc && (
        <div className="modal-overlay" onClick={() => setEditingDoc(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
              <button className="icon-btn" onClick={() => setEditingDoc(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value as DocumentCategory })}>
                  {DOCUMENT_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DocumentStatus })}>
                  {DOCUMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingDoc(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}