import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_documents, create_document, update_document, delete_document, verify_document, list_employees } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DocumentResponse, DocumentCreate, DocumentUpdate, DocumentListParams, DocumentType, DocumentStatus, EmployeeResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';

export default function DocumentsPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingDoc, setRejectingDoc] = useState<DocumentResponse | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null);
  const [form, setForm] = useState<DocumentCreate>({ employee_id: '', document_type: 'i9_section1', file_name: '' });
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);

  const loadData = async (params: DocumentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [docsData, employeesData] = await Promise.all([
        list_documents(params),
        list_employees({ page_size: 100 })
      ]);
      setDocuments(docsData.items);
      setTotal(docsData.total);
      setEmployees(employeesData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreateModal = () => {
    setEditingDocument(null);
    setForm({ employee_id: '', document_type: 'i9_section1', file_name: '', file_url: '', notes: '' });
    setShowModal(true);
  };

  const openEditModal = (doc: DocumentResponse) => {
    setEditingDocument(doc);
    setForm({ employee_id: doc.employee_id, document_type: doc.document_type, file_name: doc.file_name, file_url: doc.file_url || '', notes: doc.notes || '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingDocument) {
        const updateData: DocumentUpdate = { file_name: form.file_name, file_url: form.file_url, notes: form.notes };
        await update_document(editingDocument.id, updateData);
        setToast('Document updated successfully');
      } else {
        await create_document(form);
        setToast('Document created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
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

  const handleVerify = async (doc: DocumentResponse) => {
    setVerifying(doc.id);
    try {
      await verify_document(doc.id, 'verify');
      setToast('Document verified');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(null);
    }
  };

  const openRejectModal = (doc: DocumentResponse) => {
    setRejectingDoc(doc);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectingDoc) return;
    setVerifying(rejectingDoc.id);
    try {
      await verify_document(rejectingDoc.id, 'reject', rejectionReason);
      setToast('Document rejected');
      setShowRejectModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(null);
    }
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'employee_name', header: 'Employee' },
    { key: 'file_name', header: 'File Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'verified_by', header: 'Verified By', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status === 'submitted' && (
          <>
            <button className="btn btn-success btn-sm" onClick={(e) => { e.stopPropagation(); handleVerify(row); }} disabled={verifying === row.id}>{verifying === row.id ? '...' : '✓'}</button>
            <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); openRejectModal(row); }} disabled={verifying === row.id}>✗</button>
          </>
        )}
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEditModal(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Document</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.employee_id || ''} onChange={(e) => setFilters(f => ({ ...f, employee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Employees</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.document_type || ''} onChange={(e) => setFilters(f => ({ ...f, document_type: (e.target.value as DocumentType) || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: (e.target.value as DocumentStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={documents} columns={columns} onRowClick={(row) => navigate(`/documents/${row.id}`)} keyExtractor={(row) => row.id} />
            <div className="pagination">
              <div className="pagination-info">Showing {documents.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={documents.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editingDocument ? 'Edit Document' : 'Add Document'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editingDocument && (
                <div className="form-group"><label className="form-label">Employee <span className="required">*</span></label><select className="form-select" value={form.employee_id} onChange={(e) => setForm(f => ({ ...f, employee_id: e.target.value }))}><option value="">Select Employee</option>{employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={form.document_type} onChange={(e) => setForm(f => ({ ...f, document_type: e.target.value as DocumentType }))} disabled={!!editingDocument}>{DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input type="text" className="form-input" value={form.file_name} onChange={(e) => setForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL</label><input type="text" className="form-input" value={form.file_url || ''} onChange={(e) => setForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Reject Document</h3><button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Rejection Reason</label><textarea className="form-textarea" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Enter reason for rejection..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={verifying !== null}>{verifying ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}