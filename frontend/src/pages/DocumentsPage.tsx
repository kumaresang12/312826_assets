import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, upload_document, update_document, get_loans } from '../api-client'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'
import type { DocumentResponse, DocumentsListParams, DocumentRequest, LoanResponse, DocumentStatus } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [filters, setFilters] = useState<DocumentsListParams>({});
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<DocumentResponse | null>(null);
  const [form, setForm] = useState<DocumentRequest>({
    loan_id: '',
    document_type: 'identity',
    file_name: '',
    file_url: '',
    description: '',
  });
  const [verifyForm, setVerifyForm] = useState({ status: 'verified' as DocumentStatus, verification_notes: '' });
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: DocumentsListParams = {}) => {
    setLoading(true);
    try {
      const [docsData, loansData] = await Promise.all([
        get_documents(params),
        get_loans({ page_size: 100 })
      ]);
      setDocuments(docsData.documents);
      setLoans(loansData.loans);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof DocumentsListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await upload_document(form);
      setDocuments(prev => [created, ...prev]);
      setShowCreateModal(false);
      setToast('Document uploaded successfully');
      setForm({
        loan_id: '',
        document_type: 'identity',
        file_name: '',
        file_url: '',
        description: '',
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleVerify = (doc: DocumentResponse, status: DocumentStatus) => {
    setVerifyingDoc(doc);
    setVerifyForm({ status, verification_notes: '' });
    setShowVerifyModal(true);
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingDoc) return;
    try {
      const updated = await update_document(verifyingDoc.id, verifyForm);
      setDocuments(prev => prev.map(doc => doc.id === updated.id ? updated : doc));
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      setToast(`Document ${verifyForm.status === 'verified' ? 'verified' : 'rejected'} successfully`);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { 
      key: 'document_type', 
      header: 'Type',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    { 
      key: 'loan_id', 
      header: 'Loan',
      render: (value) => {
        const loan = loans.find(l => l.id === String(value));
        return loan ? loan.loan_number : String(value);
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    { 
      key: 'uploaded_at', 
      header: 'Uploaded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.status === 'pending' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={() => handleVerify(row, 'verified')}
              >
                Verify
              </button>
              <button 
                className="btn btn-error" 
                onClick={() => handleVerify(row, 'rejected')}
              >
                Reject
              </button>
            </>
          )}
          <button className="btn btn-secondary" onClick={() => navigate(`/documents/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Upload Document
        </button>
      </div>

      <div className="filters">
        <select 
          className="select" 
          value={filters.loan_id || ''}
          onChange={(e) => handleFilterChange('loan_id', e.target.value)}
        >
          <option value="">All Loans</option>
          {loans.map(loan => (
            <option key={loan.id} value={loan.id}>
              {loan.loan_number} - {loan.customer_name}
            </option>
          ))}
        </select>
        <select 
          className="select" 
          value={filters.document_type || ''}
          onChange={(e) => handleFilterChange('document_type', e.target.value)}
        >
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(type => (
            <option key={type} value={type}>
              {type.replace('_', ' ').toUpperCase()}
            </option>
          ))}
        </select>
        <select 
          className="select" 
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status.toUpperCase()}
            </option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={documents} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Loan *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.loan_id}
                  onChange={(e) => setForm(prev => ({ ...prev, loan_id: e.target.value }))}
                >
                  <option value="">Select Loan</option>
                  {loans.map(loan => (
                    <option key={loan.id} value={loan.id}>
                      {loan.loan_number} - {loan.customer_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select 
                  className="form-input" 
                  required
                  value={form.document_type}
                  onChange={(e) => setForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type.replace('_', ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={255}
                  value={form.file_name}
                  onChange={(e) => setForm(prev => ({ ...prev, file_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">File URL *</label>
                <input 
                  type="url" 
                  className="form-input" 
                  required
                  maxLength={500}
                  value={form.file_url}
                  onChange={(e) => setForm(prev => ({ ...prev, file_url: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={200}
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {verifyForm.status === 'verified' ? 'Verify' : 'Reject'} Document
              </h2>
            </div>
            <form onSubmit={handleVerifySubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">Document</label>
                <div>{verifyingDoc.file_name}</div>
              </div>
              <div className="form-group">
                <label className="form-label">
                  {verifyForm.status === 'verified' ? 'Verification' : 'Rejection'} Notes
                </label>
                <textarea 
                  className="form-input" 
                  rows={3}
                  maxLength={500}
                  value={verifyForm.verification_notes}
                  onChange={(e) => setVerifyForm(prev => ({ ...prev, verification_notes: e.target.value }))}
                  style={{ resize: 'vertical', height: 'auto' }}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className={`btn ${verifyForm.status === 'verified' ? 'btn-success' : 'btn-error'}`}
                >
                  {verifyForm.status === 'verified' ? 'Verify' : 'Reject'} Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}