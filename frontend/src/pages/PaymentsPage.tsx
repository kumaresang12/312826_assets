import { useState, useEffect } from 'react';
import { get_payments, get_payment_receipt } from '../api-client';
import type { PaymentResponse, PaymentListParams } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PaymentListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    loadPayments();
  }, [filters]);

  useEffect(() => {
    setFilters(prev => ({ ...prev, status: selectedStatuses.length > 0 ? selectedStatuses as any : undefined }));
  }, [selectedStatuses]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const response = await get_payments(filters);
      setPayments(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = async (paymentId: string) => {
    setDownloading(paymentId);
    try {
      const blob = await get_payment_receipt(paymentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `payment-receipt-${paymentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setToast('Receipt downloaded');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  const handleStatusFilter = (status: string, checked: boolean) => {
    if (checked) {
      setSelectedStatuses([...selectedStatuses, status]);
    } else {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status));
    }
  };

  const columns: Column<PaymentResponse>[] = [
    { key: 'id', header: 'Payment ID', render: (value) => String(value).slice(0, 8) },
    { key: 'payment_date', header: 'Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'amount', header: 'Amount', render: (value) => `₹${Number(value).toLocaleString()}` },
    { key: 'payment_method', header: 'Method', render: (value) => String(value).replace('_', ' ') },
    { key: 'reference_number', header: 'Reference' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <button 
          className="btn btn-outline" 
          onClick={() => handleDownloadReceipt(String(value))}
          disabled={downloading === String(value) || row.status !== 'COMPLETED'}
        >
          {downloading === String(value) ? 'Downloading...' : 'Receipt'}
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payment History</h1>
        <p className="page-subtitle">Track all your loan payments</p>
      </div>

      <div className="filters">
        <div className="filters-row">
          <div className="form-group">
            <label className="form-label">Status</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
              {PAYMENT_STATUS_OPTIONS.map(status => (
                <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <input
                    type="checkbox"
                    checked={selectedStatuses.includes(status)}
                    onChange={(e) => handleStatusFilter(status, e.target.checked)}
                  />
                  <span style={{ fontSize: '0.875rem' }}>{status}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Payment Method</label>
            <select
              className="form-select"
              value={filters.payment_method || ''}
              onChange={(e) => setFilters({ ...filters, payment_method: e.target.value as any })}
            >
              <option value="">All Methods</option>
              {PAYMENT_METHOD_OPTIONS.map(method => (
                <option key={method} value={method}>{method.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-outline" onClick={loadPayments}>
            Refresh
          </button>
        </div>
      </div>

      <DataTable data={payments} columns={columns} loading={loading} />

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}