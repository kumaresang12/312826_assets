import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_receipt, delete_receipt, process_receipt_ocr } from '../api-client';
import { OCR_STATUS_OPTIONS } from '../types';
import type { ReceiptResponse } from '../types';

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<ReceiptResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [processingOcr, setProcessingOcr] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');

  const loadReceipts = async () => {
    try {
      setLoading(true);
      // Since there's no list receipts endpoint, we'll simulate with empty array
      setReceipts([]);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this receipt?')) return;
    try {
      await delete_receipt(id);
      setToast('Receipt deleted successfully');
      loadReceipts();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleProcessOcr = async (id: string) => {
    setProcessingOcr(id);
    try {
      await process_receipt_ocr(id);
      setToast('OCR processing initiated');
      loadReceipts();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setProcessingOcr(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const classes = {
      pending: 'badge-secondary',
      processing: 'badge-warning',
      completed: 'badge-success',
      failed: 'badge-error'
    };
    return (
      <span className={`badge ${classes[status as keyof typeof classes] || 'badge-secondary'}`}>
        {status}
      </span>
    );
  };

  const filteredReceipts = statusFilter 
    ? receipts.filter(receipt => receipt.ocr_status === statusFilter)
    : receipts;

  const columns: Column<ReceiptResponse>[] = [
    {
      key: 'filename',
      header: 'Filename'
    },
    {
      key: 'created_at',
      header: 'Upload Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'ocr_status',
      header: 'OCR Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'file_size',
      header: 'File Size',
      render: (value) => `${(Number(value) / 1024).toFixed(1)} KB`
    },
    {
      key: 'expense_id',
      header: 'Linked Expense',
      render: (value) => value ? 'Yes' : 'No'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => handleProcessOcr(row.id)}
            disabled={processingOcr === row.id || row.ocr_status === 'completed'}
          >
            {processingOcr === row.id ? 'Processing...' : 'Process OCR'}
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Receipts</h1>
        <button className="btn btn-primary" onClick={() => window.location.href = '/upload'}>
          Upload Receipt
        </button>
      </div>

      <div className="filters">
        <h3>Filters</h3>
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">OCR Status</label>
            <select
              className="form-control form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {OCR_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredReceipts}
        columns={columns}
        loading={loading}
        emptyMessage="No receipts found"
      />

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}