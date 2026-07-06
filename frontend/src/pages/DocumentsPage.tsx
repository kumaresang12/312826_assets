import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, create_document, update_document, delete_document, get_users } from '../api-client'
import type { DocumentResponse, CreateDocumentRequest, UpdateDocumentRequest, DocumentListParams, UserResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [editDocument, setEditDocument] = useState<DocumentResponse | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [form, setForm] = useState<CreateDocumentRequest>({
    user_id: '',
    document_type: 'transcript',
    file: null as any,
    expiry_date: ''
  });
  const [verifyForm, setVerifyForm] = useState<UpdateDocumentRequest>({
    status: 'pending',
    verification_notes: '',
    expiry_date: ''
  });
  const [openSections, setOpenSections] = useState({ filters: true });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [docsData, usersData] = await Promise.all([
        get_documents(filters),
        get_users()
      ]);
      setDocuments(docsData.documents);
      setUsers(usersData.users);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.first_name} ${user.last_name}` : 'Unknown';
  };

  const handleCreate = async () => {
    try {
      const newDoc = await create_document(form);
      setDocuments([newDoc, ...documents]);
      setShowModal(false);
      resetForm();
      setToast('Document uploaded successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleVerify = (document: DocumentResponse) => {
    setEditDocument(document);
    setVerifyForm({
      status: document.status,
      verification_notes: document.verification_notes || '',
      expiry_date: document.expiry_date || ''
    });
    setShowVerifyModal(true);
  };

  const handleUpdate = async () => {
    if (!editDocument) return;
    try {
      const updatedDoc = await update_document(editDocument.id, verifyForm);
      setDocuments(documents.map(d => d.id === editDocument.id ? updatedDoc : d));
      setShowVerifyModal(false);
      setEditDocument(null);
      setToast('Document updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await delete_document(id);
      setDocuments(documents.filter(d => d.id !== id));
      setToast('Document deleted successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      user_id: '',
      document_type: 'transcript',
      file: null as any,
      expiry_date: ''
    });
  };

  const getStatusBadge = (status: string) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'pending': return `${baseClass} status-pending`;
      case 'verified': return `${baseClass} status-verified`;
      case 'rejected': return `${baseClass} status-rejected`;
      case 'expired': return `${baseClass} status-expired`;
      default: return baseClass;
    }
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'document_type', header: 'Type', render: (value) => <span className="font-medium">{String(value)}</span> },
    { key: 'file_name', header: 'File Name' },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusBadge(String(value))}>{String(value)}</span> },
    { key: 'user_id', header: 'User', render: (value) => getUserName(String(value)) },
    { key: 'expiry_date', header: 'Expiry Date', render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Uploaded', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => window.open(row.file_url, '_blank')} title="Download">
            📥
          </button>
          <button className="action-btn" onClick={() => handleVerify(row)} title="Verify">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Upload Document
        </button>
      </div>

      <div className="card filters-card">
        <div className="card-header">
          <div className="filters-header" onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}>
            <h3 className="card-title">Filters</h3>
            <span>{openSections.filters ? '−' : '+'}</span>
          </div>
        </div>
        {openSections.filters && (
          <div className="card-content">
            <div className="filters-content">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                >
                  <option value="">All Statuses</option>
                  {DOCUMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type</label>
                <select
                  className="form-select"
                  value={filters.document_type || ''}
                  onChange={(e) => setFilters({ ...filters, document_type: e.target.value as any || undefined })}
                >
                  <option value="">All Types</option>
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">User</label>
                <select
                  className="form-select"
                  value={filters.user_id || ''}
                  onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
                >
                  <option value="">All Users</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <DataTable data={documents} columns={columns} loading={loading} emptyMessage="No documents found" />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); resetForm(); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">User *</label>
                <select
                  className="form-select"
                  value={form.user_id}
                  onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                >
                  <option value="">Select User</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  value={form.document_type}
                  onChange={(e) => setForm({ ...form, document_type: e.target.value as any })}
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  className="form-input"
                  type="file"
                  onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null as any })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.expiry_date || ''}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Upload
              </button>
            </div>
          </div>
        </div>
      )}

      {showVerifyModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => { setShowVerifyModal(false); setEditDocument(null); }}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={verifyForm.status || ''}
                  onChange={(e) => setVerifyForm({ ...verifyForm, status: e.target.value as any })}
                >
                  {DOCUMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Verification Notes</label>
                <textarea
                  className="form-textarea"
                  value={verifyForm.verification_notes || ''}
                  onChange={(e) => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input
                  className="form-input"
                  type="date"
                  value={verifyForm.expiry_date || ''}
                  onChange={(e) => setVerifyForm({ ...verifyForm, expiry_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowVerifyModal(false); setEditDocument(null); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdate}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="toast error">
          {error}
          <button onClick={() => setError(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}

export default DocumentsPage;