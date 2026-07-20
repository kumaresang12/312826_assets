import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_booking_payments, create_payment } from '../api-client';
import type { PaymentResponse, PaymentCreateRequest } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';

interface PaymentsPageProps {
  bookingId: string;
}

export default function PaymentsPage({ bookingId }: PaymentsPageProps) {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<PaymentCreateRequest>({
    amount: 0,
    payment_method: 'cash',
    reference: '',
    notes: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadPayments();
  }, [bookingId]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await get_booking_payments(bookingId);
      setPayments(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newPayment = await create_payment(bookingId, createForm);
      setPayments(prev => [...prev, newPayment]);
      setShowCreateModal(false);
      setCreateForm({
        amount: 0,
        payment_method: 'cash',
        reference: '',
        notes: ''
      });
      setToast('Payment created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<PaymentResponse>[] = [
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { 
      key: 'payment_method', 
      header: 'Method',
      render: (value) => <span className="status-pill">{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'reference', header: 'Reference' },
    { 
      key: 'created_at', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  if (loading) return <div className="loading">Loading payments...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Payments</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Payment
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable data={payments} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Payment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label>Amount *</label>
                <input 
                  type="number"
                  className="input"
                  min="0.01"
                  step="0.01"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Payment Method *</label>
                <select 
                  className="select"
                  value={createForm.payment_method}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, payment_method: e.target.value as any }))}
                  required
                >
                  {PAYMENT_METHOD_OPTIONS.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Reference</label>
                <input 
                  type="text"
                  className="input"
                  value={createForm.reference}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, reference: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea 
                  className="textarea"
                  value={createForm.notes}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Payment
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