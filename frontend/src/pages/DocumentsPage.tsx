import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_documents, create_document, delete_document, verify_document, list_customers } from '../api-client';
import type { DocumentResponse, DocumentCreateRequest, DocumentVerificationRequest, DocumentListParams, CustomerResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [createForm, setCreateForm] = useState<DocumentCreateRequest>({ customer_id: '', document_type: 'IDENTITY', file_name: '', file_url: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerificationRequest>({ verification_status: 'VERIFIED' });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    try {
      const res = await list_documents(params);
      setDocuments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await list_customers({ page_size: 100 });
      setCustomers(res.items);
    } catch {}
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadCustomers(); }, []);
  const getVerifyPillClass = (status?: string) => {
    switch (status) { case 'PENDING': return 'pill pill-pending'; case 'VERIFIED': return 'pill pill-verified'; case 'REJECTED': return 'pill pill-rejected'; default: return 'pill'; }
  };
  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name', render: (v, row) => <a href={row.file_url} target="_blank" rel="noreferrer">{String(v)}</a> },
    { key: 'document_type', header: 'Type' },
    { key: 'customer_name', header: 'Customer', render: v => String(v || 'N/A') },
    { key: 'verification_status', header: 'Status', render: (_, row) => <span className={getVerifyPillClass(row.verification_status)}>{row.verification_status || 'N/A'}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.verification_status === 'PENDING' && <button className="icon-btn" title="Verify" onClick={() => { setSelectedDoc(row); setVerifyForm({ verification_status: 'VERIFIED' }); setShowVerifyModal(true); }}>✓</button>}
        {row.verification_status === 'PENDING' && <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>}
      </div>
    )}
  ];
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_document(createForm);
      setShowCreateModal(false);
      setCreateForm({ customer_id: '', document_type: 'IDENTITY', file_name: '', file_url: '' });
      loadData(filters);
      setToast('Document uploaded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(id);
      loadData(filters);
      setToast('Document deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleVerify = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try {
      await verify_document(selectedDoc.id, verifyForm);
      setShowVerifyModal(false);
      loadData(filters);
      setToast('Document verification updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Upload Document</button>
      </div>
      <div className="card">
        <div className="filters">
          <select value={filters.document_type || ''} onChange={e => setFilters({ ...filters, document_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={filters.verification_status || ''} onChange={e => setFilters({ ...filters, verification_status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Status</option>
            {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filters.customer_id || ''} onChange={e => setFilters({ ...filters, customer_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Customers</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={documents} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Upload Document</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Customer</label><select value={createForm.customer_id} onChange={e => setCreateForm({ ...createForm, customer_id: e.target.value })}><option value="">Select customer...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}</select></div>
              <div className="form-group"><label className="required">Document Type</label><select value={createForm.document_type} onChange={e => setCreateForm({ ...createForm, document_type: e.target.value as any })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="required">File Name</label><input value={createForm.file_name} onChange={e => setCreateForm({ ...createForm, file_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">File URL</label><input value={createForm.file_url} onChange={e => setCreateForm({ ...createForm, file_url: e.target.value })} /></div>
              <div className="form-group"><label>File Size (bytes)</label><input type="number" value={createForm.file_size_bytes || ''} onChange={e => setCreateForm({ ...createForm, file_size_bytes: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>MIME Type</label><input value={createForm.mime_type || ''} onChange={e => setCreateForm({ ...createForm, mime_type: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Verify Document</h2><button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Status</label><select value={verifyForm.verification_status} onChange={e => setVerifyForm({ ...verifyForm, verification_status: e.target.value as any })}><option value="VERIFIED">VERIFIED</option><option value="REJECTED">REJECTED</option></select></div>
              <div className="form-group"><label>Notes</label><textarea value={verifyForm.verification_notes || ''} onChange={e => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}