import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_documentation,
  get_documentation_item,
  create_documentation,
  update_documentation,
  delete_documentation
} from '../api-client';
import type { Documentation, DocumentationCreate, DocumentationUpdate, DocumentationListParams } from '../types';
import { DOC_TYPE_OPTIONS, DOC_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DocumentationsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [docs, setDocs] = useState<Documentation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentationListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Documentation | null>(null);
  const [detailDoc, setDetailDoc] = useState<Documentation | null>(null);
  const [form, setForm] = useState<DocumentationCreate>({
    title: '',
    content: '',
    doc_type: 'framework_architecture',
    author: '',
    version: '1.0',
    status: 'draft'
  });
  const loadDocs = async (params: DocumentationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_documentation(params);
      setDocs(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          const doc = await get_documentation_item(id);
          setDetailDoc(doc);
        } catch (e) {
          setError((e as Error).message);
        }
      };
      loadDetail();
    } else {
      setDetailDoc(null);
      loadDocs(filters);
    }
  }, [id, filters]);
  const handleCreate = async () => {
    try {
      await create_documentation(form);
      setToast('Documentation created');
      setShowModal(false);
      resetForm();
      loadDocs(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      const updateData: DocumentationUpdate = { ...form };
      await update_documentation(editingDoc.id, updateData);
      setToast('Documentation updated');
      setShowModal(false);
      setEditingDoc(null);
      resetForm();
      loadDocs(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (docId: string) => {
    if (!window.confirm('Delete this documentation?')) return;
    try {
      await delete_documentation(docId);
      setToast('Documentation deleted');
      loadDocs(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const resetForm = () => {
    setForm({
      title: '',
      content: '',
      doc_type: 'framework_architecture',
      author: '',
      version: '1.0',
      status: 'draft'
    });
  };
  const openEdit = (doc: Documentation) => {
    setEditingDoc(doc);
    setForm({
      title: doc.title,
      content: doc.content,
      doc_type: doc.doc_type,
      author: doc.author,
      version: doc.version,
      status: doc.status
    });
    setShowModal(true);
  };
  const columns: Column<Documentation>[] = [
    { key: 'title', header: 'Title' },
    { key: 'doc_type', header: 'Type' },
    { key: 'author', header: 'Author' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{v}</span> },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => navigate(`/documentation/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => openEdit(row)}>Edit</button>
          <button className="btn-icon btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
        </div>
      )
    }
  ];
  if (detailDoc) {
    return (
      <div className="page-container">
        <div className="page-header">
          <button className="btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1>Documentation Details</h1>
          <button className="btn-primary" onClick={() => openEdit(detailDoc)}>Edit</button>
        </div>
        <div className="detail-card">
          <div className="detail-row"><label>Title:</label><span>{detailDoc.title}</span></div>
          <div className="detail-row"><label>Type:</label><span>{detailDoc.doc_type}</span></div>
          <div className="detail-row"><label>Author:</label><span>{detailDoc.author}</span></div>
          <div className="detail-row"><label>Status:</label><span className={`status-badge status-${detailDoc.status}`}>{detailDoc.status}</span></div>
          <div className="detail-row"><label>Created:</label><span>{new Date(detailDoc.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><label>Updated:</label><span>{new Date(detailDoc.updated_at).toLocaleString()}</span></div>
          <div className="detail-row full-width"><label>Content:</label><pre>{detailDoc.content}</pre></div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Edit Documentation</h2>
              <div className="form-group">
                <label>Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value as DocumentationCreate['doc_type'] })}>
                  {DOC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Author *</label>
                <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Version *</label>
                <input value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DocumentationCreate['status'] })}>
                  {DOC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Content *</label>
                <textarea rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn-primary" onClick={handleUpdate}>Update</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Documentation</h1>
        <button className="btn-primary" onClick={() => { resetForm(); setEditingDoc(null); setShowModal(true); }}>+ Add Doc</button>
      </div>
      <div className="filters-bar">
        <input
          placeholder="Search title..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          value={filters.doc_type || ''}
          onChange={(e) => setFilters({ ...filters, doc_type: (e.target.value || undefined) as DocumentationListParams['doc_type'], page: 1 })}
        >
          <option value="">All Types</option>
          {DOC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as DocumentationListParams['status'], page: 1 })}
        >
          <option value="">All Statuses</option>
          {DOC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : docs.length === 0 ? (
        <div className="empty-state">No documentation found.</div>
      ) : (
        <>
          <DataTable<Documentation> data={docs} columns={columns} />
          <div className="pagination">
            <span>Total: {total}</span>
            <button
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span>Page {filters.page}</span>
            <button
              disabled={docs.length < (filters.page_size || 20)}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingDoc ? 'Edit Documentation' : 'Add Documentation'}</h2>
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value as DocumentationCreate['doc_type'] })}>
                {DOC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Author *</label>
              <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Version *</label>
              <input value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DocumentationCreate['status'] })}>
                {DOC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Content *</label>
              <textarea rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={editingDoc ? handleUpdate : handleCreate}>
                {editingDoc ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}