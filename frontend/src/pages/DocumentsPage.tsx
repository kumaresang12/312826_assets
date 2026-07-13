import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_documents, upload_document, delete_document, get_customers, get_loans } from '../api-client';
import type { DocumentResponse, DocumentRequest, DocumentListParams, CustomerResponse, LoanResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DocumentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DocumentRequest>({
    customer_id: '',
    loan_id: '',
    document_type: 'identity',
    filename: '',
    file_data: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_documents(params);
      setDocuments(response.documents);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers();
      setCustomers(response.customers);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  const loadLoans = async () => {
    try {
      const response = await get_loans();
      setLoans(response.loans);
    } catch (e) {
      console.error('Failed to load loans:', e);
    }
  };

  useEffect(() => {
    loadDocuments(filters);
  }, [filters]);

  useEffect(() => {
    loadCustomers();
    loadLoans();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setForm({
          ...form,
          filename: file.name,
          file_data: base64.split(',')[1] || base64,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await upload_document(form);
      setDocuments([...documents, created]);
      setToast('Document uploaded successfully');
      setShowModal(false);
      setForm({
        customer_id: '',
        loan_id: '',
        document_type: 'identity',
        filename: '',
        file_data: '',
        description: '',
      });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    setDeleting(id);
    try {
      await delete_document(id);
      setDocuments(documents.filter(d => d.id !== id));
      setToast('Document deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? `${customer.first_name} ${customer.last_name}` : 'Unknown';
  };

  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    {
      key: 'document_type',
      header: 'Document Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'customer_id',
      header: 'Customer',
      render: (value) => getCustomerName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => window.open(`/api/v1/documents/${row.id}`, '_blank')}
          >
            Download
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading documents...</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setForm({
              customer_id: '',
              loan_id: '',
              document_type: 'identity',
              filename: '',
              file_data: '',
              description: '',
            });
            setShowModal(true);
          }}
        >
          + Upload Document
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select
            className="select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters({ ...filters, document_type: e.target.value as any })}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer ID</label>
          <input
            type="text"
            className="input"
            placeholder="Enter customer ID..."
            value={filters.customer_id || ''}
            onChange={(e) => setFilters({ ...filters, customer_id: e.target.value })}
          />
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}

      <DataTable data={documents} columns={columns} />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-input"
                    required
                    value={form.customer_id}
                    onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.first_name} {customer.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Loan (Optional)</label>
                  <select
                    className="form-input"
                    value={form.loan_id}
                    onChange={(e) => setForm({ ...form, loan_id: e.target.value })}
                  >
                    <option value="">Select Loan</option>
                    {loans.map(loan => (
                      <option key={loan.id} value={loan.id}>
                        {loan.loan_number}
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
                    onChange={(e) => setForm({ ...form, document_type: e.target.value as any })}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File *</label>
                  <input
                    type="file"
                    className="form-input"
                    required
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    maxLength={500}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional description..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}