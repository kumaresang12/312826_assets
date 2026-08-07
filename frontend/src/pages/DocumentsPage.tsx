import { useState, useEffect } from 'react';
import { list_documents, list_vendors, create_document, update_document, delete_document } from '../api-client';
import type { DocumentResponse, DocumentCreate, DocumentUpdate, DocumentListParams, VendorResponse } from '../types';
import { DOCUMENT_CATEGORY_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getDocStatusClass(status: string): string {
  switch (status) {
    case 'PENDING': return 'pill-yellow';
    case 'VALIDATED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    case 'EXPIRED': return 'pill-gray';
    default: return 'pill-gray';
  }
}
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<DocumentResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<DocumentCreate>({
    vendor_id: '',
    category: 'OTHER',
    document_type: '',
    file_name: '',
    file_url: '',
  });
  const [editData, setEditData] = useState<DocumentUpdate>({});
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const [docs, vends] = await Promise.all([
        list_documents(params),
        list_vendors({ page_size: 100 }),
      ]);
      setDocuments(docs.items);
      setVendors(vends.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_document(formData);
      setShowCreate(false);
      setToast('Document created');
      loadData(filters);
      setFormData({ vendor_id: '', category: 'OTHER', document_type: '', file_name: '', file_url: '' });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_document(editItem.id, editData);
      setShowEdit(false);
      setEditItem(null);
      setToast('Document updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document "${doc.file_name}"?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (doc: DocumentResponse) => {
    setEditItem(doc);
    setEditData({
      document_type: doc.document_type,
      status: doc.status,
      expiry_date: doc.expiry_date,
      notes: doc.notes,
    });
    setShowEdit(true);
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'category', header: 'Category' },
    { key: 'document_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${getDocStatusClass(val as string)}`}>{val as string}</span> },
    { key: 'expiry_date', header: 'Expiry', render: (val) => val ? new Date(val as string).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Document</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.vendor_id || ''}
          onChange={e => setFilters(f => ({ ...f, vendor_id: e.target.value || undefined }))}
        >
          <option value="">All Vendors</option>
          {vendors.map(v => <option key={v.id} value={v.id}>{v.company_name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.category || ''}
          onChange={e => setFilters(f => ({ ...f, category: e.target.value as DocumentListParams['category'] || undefined }))}
        >
          <option value="">All Categories</option>
          {DOCUMENT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as DocumentListParams['status'] || undefined }))}
        >
          <option value="">All Status</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading documents...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable<DocumentResponse>
            data={documents}
            columns={columns}
            actions={(row) => (
              <div className="actions-row">
                <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Vendor <span className="required">*</span></label>
              <select className="form-select" value={formData.vendor_id} onChange={e => setFormData(f => ({ ...f, vendor_id: e.target.value }))}>
                <option value="">Select vendor</option>
                {vendors.map(v => <option key={v.id} value={v.id}>{v.company_name}</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category <span className="required">*</span></label>
                <select className="form-select" value={formData.category} onChange={e => setFormData(f => ({ ...f, category: e.target.value as DocumentCreate['category'] }))}>
                  {DOCUMENT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <input className="form-input" placeholder="e.g., W-9, COI" value={formData.document_type} onChange={e => setFormData(f => ({ ...f, document_type: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">File Name <span className="required">*</span></label>
              <input className="form-input" value={formData.file_name} onChange={e => setFormData(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">File URL <span className="required">*</span></label>
              <input className="form-input" value={formData.file_url} onChange={e => setFormData(f => ({ ...f, file_url: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">File Size (bytes)</label>
                <input className="form-input" type="number" value={formData.file_size_bytes || ''} onChange={e => setFormData(f => ({ ...f, file_size_bytes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input className="form-input" type="date" value={formData.expiry_date || ''} onChange={e => setFormData(f => ({ ...f, expiry_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <input className="form-input" value={editData.document_type || ''} onChange={e => setEditData(d => ({ ...d, document_type: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editData.status || ''} onChange={e => setEditData(d => ({ ...d, status: e.target.value as DocumentUpdate['status'] }))}>
                  {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Expiry Date</label>
              <input className="form-input" type="date" value={editData.expiry_date || ''} onChange={e => setEditData(d => ({ ...d, expiry_date: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editData.notes || ''} onChange={e => setEditData(d => ({ ...d, notes: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}