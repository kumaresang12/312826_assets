import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_payments, 
  create_payment, 
  get_payment, 
  refund_payment,
  get_orders 
} from '../api-client';
import type { 
  PaymentResponse, 
  PaymentRequest, 
  PaymentListParams,
  PaymentStatus,
  PaymentMethod,
  OrderResponse,
  RefundRequest
} from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({});
  const [createForm, setCreateForm] = useState<PaymentRequest>({
    order_id: '',
    amount: 0,
    payment_method: 'CREDIT_CARD',
    payment_details: {},
  });
  const [refundForm, setRefundForm] = useState<RefundRequest>({
    amount: 0,
    reason: '',
  });
  const [processing, setProcessing] = useState<string | null>(null);

  const loadPayments = async (params: PaymentListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_payments(params);
      setPayments(response.payments);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      const response = await get_orders({ page_size: 100 });
      setOrders(response.orders);
    } catch (err) {
      console.error('Failed to load orders:', err);
    }
  };

  useEffect(() => {
    loadPayments(filters);
  }, [filters]);

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPayment = await create_payment(createForm);
      setPayments(prev => [newPayment, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        order_id: '',
        amount: 0,
        payment_method: 'CREDIT_CARD',
        payment_details: {},
      });
      setToast('Payment processed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleViewDetails = async (payment: PaymentResponse) => {
    try {
      const fullPayment = await get_payment(payment.id);
      setSelectedPayment(fullPayment);
      setShowDetailModal(true);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayment) return;
    
    setProcessing(selectedPayment.id);
    try {
      const refundedPayment = await refund_payment(selectedPayment.id, refundForm);
      setPayments(prev => prev.map(payment => 
        payment.id === selectedPayment.id ? refundedPayment : payment
      ));
      setShowRefundModal(false);
      setSelectedPayment(null);
      setRefundForm({ amount: 0, reason: '' });
      setToast('Refund processed successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const openRefundModal = (payment: PaymentResponse) => {
    setSelectedPayment(payment);
    setRefundForm({
      amount: payment.amount,
      reason: '',
    });
    setShowRefundModal(true);
  };

  const getStatusClassName = (status: PaymentStatus) => {
    return `status-pill status-${status.toLowerCase()}`;
  };

  const handlePaymentMethodChange = (method: PaymentMethod, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      payment_method: checked 
        ? [...(prev.payment_method || []), method]
        : (prev.payment_method || []).filter(m => m !== method)
    }));
  };

  const columns: Column<PaymentResponse>[] = [
    {
      key: 'transaction_id',
      header: 'Transaction ID',
      render: (value, row) => (
        <span 
          className="link" 
          onClick={() => handleViewDetails(row)}
          style={{ cursor: 'pointer' }}
        >
          {value}
        </span>
      )
    },
    {
      key: 'order_number',
      header: 'Order'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{Number(value).toFixed(2)}</span>
    },
    {
      key: 'payment_method',
      header: 'Method',
      render: (value) => (value as string).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={getStatusClassName(value as PaymentStatus)}>
          {value as string}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'COMPLETED' && (
            <button
              onClick={() => openRefundModal(row)}
              className="btn btn-sm btn-secondary"
              disabled={processing === row.id}
            >
              {processing === row.id ? 'Processing...' : 'Refund'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          + Process Payment
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Order</label>
          <select
            value={filters.order_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, order_id: e.target.value || undefined }))}
            className="form-select"
          >
            <option value="">All</option>
            {orders.map(order => (
              <option key={order.id} value={order.id}>{order.order_number}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as PaymentStatus || undefined }))}
            className="form-select"
          >
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Payment Methods</label>
          <div className="checkbox-group">
            {PAYMENT_METHOD_OPTIONS.map(method => (
              <div key={method} className="checkbox-item">
                <input
                  type="checkbox"
                  id={method}
                  checked={(filters.payment_method || []).includes(method)}
                  onChange={(e) => handlePaymentMethodChange(method, e.target.checked)}
                />
                <label htmlFor={method}>{method.replace('_', ' ')}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={payments}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No payments found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Order *</label>
                    <select
                      value={createForm.order_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, order_id: e.target.value }))}
                      className="form-select"
                      required
                    >
                      <option value="">Select Order</option>
                      {orders.map(order => (
                        <option key={order.id} value={order.id}>{order.order_number}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      value={createForm.amount}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                      className="form-input"
                      step="0.01"
                      min="0.01"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Method *</label>
                    <select
                      value={createForm.payment_method}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, payment_method: e.target.value as PaymentMethod }))}
                      className="form-select"
                      required
                    >
                      {PAYMENT_METHOD_OPTIONS.map(method => (
                        <option key={method} value={method}>{method.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Payment Details (JSON)</label>
                    <textarea
                      value={JSON.stringify(createForm.payment_details, null, 2)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          setCreateForm(prev => ({ ...prev, payment_details: parsed }));
                        } catch {
                          // Keep the text as-is if invalid JSON
                        }
                      }}
                      className="form-textarea"
                      rows={4}
                      placeholder="{}"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Process Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailModal && selectedPayment && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Payment Details</h2>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Transaction ID</label>
                  <div>{selectedPayment.transaction_id}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Order</label>
                  <div>{selectedPayment.order_number}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <div className="currency">{selectedPayment.amount.toFixed(2)}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Method</label>
                  <div>{selectedPayment.payment_method.replace('_', ' ')}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <span className={getStatusClassName(selectedPayment.status)}>
                    {selectedPayment.status}
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">Processed At</label>
                  <div>{new Date(selectedPayment.processed_at).toLocaleString()}</div>
                </div>

                <div className="form-group full">
                  <label className="form-label">Gateway Response</label>
                  <pre style={{ background: 'var(--gray-50)', padding: '1rem', borderRadius: '4px', fontSize: '0.875rem' }}>
                    {JSON.stringify(selectedPayment.gateway_response, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                onClick={() => setShowDetailModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showRefundModal && selectedPayment && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Refund Payment</h2>
            </div>
            <form onSubmit={handleRefund}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Transaction ID</label>
                    <div>{selectedPayment.transaction_id}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Original Amount</label>
                    <div className="currency">{selectedPayment.amount.toFixed(2)}</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Refund Amount *</label>
                    <input
                      type="number"
                      value={refundForm.amount}
                      onChange={(e) => setRefundForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                      className="form-input"
                      step="0.01"
                      min="0.01"
                      max={selectedPayment.amount}
                      required
                    />
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Reason</label>
                    <textarea
                      value={refundForm.reason || ''}
                      onChange={(e) => setRefundForm(prev => ({ ...prev, reason: e.target.value }))}
                      className="form-textarea"
                      rows={3}
                      maxLength={500}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-danger"
                  disabled={processing === selectedPayment.id}
                >
                  {processing === selectedPayment.id ? 'Processing...' : 'Process Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}