import { useEffect, useState } from 'react';
import { list_emi_payments, record_emi_payment } from '../api-client';
import type { EMIPaymentResponse, EMIPaymentCreateRequest, EMIPaymentListParams } from '../types';
import DataTable from '../components/DataTable';

export default function EmiPaymentsPage() {
  const [payments, setPayments] = useState<EMIPaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EMIPaymentListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<EMIPaymentCreateRequest>({ emi_schedule_id: '', amount_paid: 0, payment_method: 'NACH' });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_emi_payments(filters);
      setPayments(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const handleCreate = async () => {
    try {
      await record_emi_payment(form);
      setToast('Payment recorded');
      setShowModal(false);
      setForm({ emi_schedule_id: '', amount_paid: 0, payment_method: 'NACH' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns = [
    { key: 'id' as keyof EMIPaymentResponse, header: 'ID' },
    { key: 'emi_schedule_id' as keyof EMIPaymentResponse, header: 'Schedule ID' },
    { key: 'amount_paid' as keyof EMIPaymentResponse, header: 'Amount Paid' },
    { key: 'payment_date' as keyof EMIPaymentResponse, header: 'Date' },
    { key: 'payment_method' as keyof EMIPaymentResponse, header: 'Method' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>EMI Payments</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">Record Payment</button>
      </div>
      <div className="filters">
        <input placeholder="Loan ID" value={filters.loan_id || ''} onChange={e => setFilters({ ...filters, loan_id: e.target.value })} />
      </div>
      {payments.length === 0 ? <p>No EMI payments found.</p> : (
        <DataTable data={payments} columns={columns} />
      )}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Record EMI Payment</h2>
            <label>Schedule ID<input value={form.emi_schedule_id} onChange={e => setForm({ ...form, emi_schedule_id: e.target.value })} /></label>
            <label>Amount Paid<input type="number" value={form.amount_paid} onChange={e => setForm({ ...form, amount_paid: Number(e.target.value) })} /></label>
            <label>Payment Method
              <select value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as EMIPaymentCreateRequest['payment_method'] })}>
                <option value="NACH">NACH</option>
                <option value="UPI">UPI</option>
                <option value="NETBANKING">NETBANKING</option>
                <option value="CASH">CASH</option>
                <option value="CHEQUE">CHEQUE</option>
              </select>
            </label>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleCreate} className="btn btn-primary">Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}