import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_payments, get_payment } from '../api-client';
import type { PaymentResponse, PaymentListParams, PaymentStatus } from '../types';
import { PAYMENT_STATUS_OPTIONS } from '../types';
export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadPayments();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_payments(filters);
      setPayments(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleRowClick = async (payment: PaymentResponse) => {
    setLoadingDetail(true);
    try {
      const detail = await get_payment(payment.id);
      setSelectedPayment(detail);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoadingDetail(false);
    }
  };
  const formatCurrency = (amount: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  const formatDateTime = (date: string | null) => date ? new Date(date).toLocaleString() : '-';
  const columns: Column<PaymentResponse>[] = [
    { key: 'transaction_reference', header: 'Transaction Ref' },
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'supplier_name', header: 'Supplier', render: v => v || '-' },
    { key: 'amount', header: 'Amount', render: (_, row) => <span className="amount">{formatCurrency(row.amount, row.currency)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'settled_at', header: 'Settled', render: v => formatDateTime(v as string | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-icon" onClick={loadPayments} title="Refresh">🔄</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" placeholder="Transaction reference..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentStatus || undefined, page: 1 }))}>
              <option value="">All</option>
              {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={payments} columns={columns} keyField="id" onRowClick={handleRowClick} />
            <div className="pagination">
              <span className="pagination-info">Showing {payments.length} of {total} payments</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {selectedPayment && (
        <div className="modal-overlay" onClick={() => setSelectedPayment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Payment Details</h2>
              <button className="btn btn-icon" onClick={() => setSelectedPayment(null)}>✕</button>
            </div>
            <div className="modal-body">
              {loadingDetail ? <div className="loading">Loading...</div> : (
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Transaction Reference</div>
                    <div className="detail-value">{selectedPayment.transaction_reference}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Invoice Number</div>
                    <div className="detail-value">{selectedPayment.invoice_number}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Supplier</div>
                    <div className="detail-value">{selectedPayment.supplier_name || '-'}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Amount</div>
                    <div className="detail-value amount">{formatCurrency(selectedPayment.amount, selectedPayment.currency)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Status</div>
                    <div className="detail-value"><span className={`status-pill status-${selectedPayment.status}`}>{selectedPayment.status}</span></div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Virtual Card</div>
                    <div className="detail-value">****{selectedPayment.virtual_card_last_four}</div>
                  </div>
                  {selectedPayment.settlement_confirmation && (
                    <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                      <div className="detail-label">Settlement Confirmation</div>
                      <div className="detail-value">{selectedPayment.settlement_confirmation}</div>
                    </div>
                  )}
                  {selectedPayment.settled_at && (
                    <div className="detail-item">
                      <div className="detail-label">Settled At</div>
                      <div className="detail-value">{formatDateTime(selectedPayment.settled_at)}</div>
                    </div>
                  )}
                  {selectedPayment.failure_reason && (
                    <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                      <div className="detail-label">Failure Reason</div>
                      <div className="detail-value" style={{ color: 'var(--danger)' }}>{selectedPayment.failure_reason}</div>
                    </div>
                  )}
                  <div className="detail-item">
                    <div className="detail-label">Created</div>
                    <div className="detail-value">{formatDateTime(selectedPayment.created_at)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Updated</div>
                    <div className="detail-value">{formatDateTime(selectedPayment.updated_at)}</div>
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedPayment(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}