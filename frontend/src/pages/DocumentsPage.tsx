import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_documents, list_workers, create_document, update_document, delete_document } from '../api-client';
import type { Document, DocumentCreate, DocumentUpdate, DocumentListParams, Worker } from '../types';
import { DOCUMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'Pending': return 'pill-gray';
    case 'Uploaded': return 'pill-blue';
    case 'Verified': return 'pill-green';
    case 'Rejected': return 'pill-red';
    case 'Expired': return 'pill-dark-red';
    default: return 'pill-gray';
  }
}
export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DocumentListParams>({
    worker_id: undefined,
    status: undefined,
    overdue: searchParams.get('overdue') === 'true' ? true : undefined,
    expiring_within_days: searchParams.get('expiring_within_days') ? Number(searchParams.get('expiring_within_days')) : undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editDoc, setEditDoc] = useState<Document | null>(null);
  const [form, setForm] = useState<DocumentCreate>({ worker_id: '', document_name: '', due_date: '' });
  const [editForm, setEditForm] = useState<DocumentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [docsRes, workersRes] = await Promise.all([
        list_documents(filters),
        list_workers({ page_size: 100 })
      ]);
      setDocuments(docsRes.items);
      setTotal(docsRes.total);
      setPage(docsRes.page);
      setTotalPages(docsRes.total_pages);
      setWorkers(workersRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditDoc(null);
    setForm({ worker_id: '', document_name: '', due_date: '', description: '', expiry_date: undefined, notes: '' });
    setModalOpen(true);
  };
  const openEditModal = (doc: Document) => {
    setEditDoc(doc);
    setEditForm({
      document_name: doc.document_name,
      description: doc.description,
      due_date: doc.due_date,
      expiry_date: doc.expiry_date,
      status: doc.status,
      notes: doc.notes
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editDoc) {
        await update_document(editDoc.id, editForm);
        setToast('Document updated');
      } else {
        await create_document(form);
        setToast('Document created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (doc: Document) => {
    if (!window.confirm(`Delete ${doc.document_name}?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (doc: Document, newStatus: string) => {
    try {
      await update_document(doc.id, { status: newStatus as Document['status'] });
      setToast('Status updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<Document>[] = [
    { key: 'worker_name', header: 'Worker' },
    { key: 'document_name', header: 'Document', render: (v, row) => (
      <span>
        {String(v)}
        {row.is_overdue && <span className="badge badge-overdue">⚠ Overdue</span>}
        {row.is_expiring_soon && <span className="badge badge-expiring">⏰ Expiring</span>}
      </span>
    )},
    { key: 'due_date', header: 'Due Date' },
    { key: 'expiry_date', header: 'Expiry', render: v => String(v || '-') },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
        {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Document</button>
      </div>
      <div className="filters-bar">
        <select className="form-select" value={filters.worker_id || ''} onChange={e => setFilters(f => ({ ...f, worker_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Workers</option>
          {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="form-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DocumentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="form-checkbox">
          <input type="checkbox" checked={filters.overdue === true} onChange={e => setFilters(f => ({ ...f, overdue: e.target.checked ? true : undefined, page: 1 }))} />
          Overdue only
        </label>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading documents...</div> : (
          <>
            <DataTable<Document> data={documents} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {documents.length} of {total} documents</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editDoc ? 'Edit Document' : 'Add Document'}</h2><button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              {!editDoc && (
                <div className="form-group"><label className="form-label required">Worker</label>
                  <select className="form-select-full" value={form.worker_id} onChange={e => setForm(f => ({ ...f, worker_id: e.target.value }))}>
                    <option value="">Select worker...</option>
                    {workers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label required">Document Name</label>
                <input className="form-input-full" value={editDoc ? editForm.document_name || '' : form.document_name} onChange={e => editDoc ? setEditForm(f => ({ ...f, document_name: e.target.value })) : setForm(f => ({ ...f, document_name: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label">Description</label>
                <textarea className="form-textarea" value={editDoc ? editForm.description || '' : form.description || ''} onChange={e => editDoc ? setEditForm(f => ({ ...f, description: e.target.value })) : setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label required">Due Date</label>
                <input type="date" className="form-input-full" value={editDoc ? editForm.due_date || '' : form.due_date} onChange={e => editDoc ? setEditForm(f => ({ ...f, due_date: e.target.value })) : setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group"><label className="form-label">Expiry Date</label>
                <input type="date" className="form-input-full" value={editDoc ? editForm.expiry_date || '' : form.expiry_date || ''} onChange={e => editDoc ? setEditForm(f => ({ ...f, expiry_date: e.target.value || null })) : setForm(f => ({ ...f, expiry_date: e.target.value || undefined }))} />
              </div>
              {editDoc && (
                <div className="form-group"><label className="form-label">Status</label>
                  <select className="form-select-full" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DocumentUpdate['status'] }))}>
                    {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editDoc ? editForm.notes || '' : form.notes || ''} onChange={e => editDoc ? setEditForm(f => ({ ...f, notes: e.target.value })) : setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}