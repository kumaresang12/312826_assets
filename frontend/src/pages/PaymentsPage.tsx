import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_payments, create_payment, update_payment, delete_payment, list_claims, list_insurance_payers } from '../api-client';
import { PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, ClaimResponse, InsurancePayerResponse } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const PaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ claim_id: '', amount: 0, payment_date: '', payment_type: 'insurance' });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PaymentListParams) => {
    setLoading(true);
    try {
      const [paymentsRes, claimsRes, payersRes] = await Promise.all([
        list_payments(params),
        list_claims({ page_size: 100 }),
        list_insurance_payers({ page_size: 100 })
      ]);
      setPayments(paymentsRes.items);
      setTotal(paymentsRes.total);
      setClaims(claimsRes.items);
      setPayers(payersRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditingPayment(null);
    setForm({ claim_id: '', amount: 0, payment_date: new Date().toISOString().split('T')[0], payment_type: 'insurance' });
    setModalOpen(true);
  };
  const openEditModal = (payment: PaymentResponse) => {
    setEditingPayment(payment);
    setForm({
      claim_id: payment.claim_id,
      amount: payment.amount,
      payment_date: payment.payment_date,
      payment_type: payment.payment_type,
      payment_method: payment.payment_method,
      check_number: payment.check_number || undefined,
      reference_number: payment.reference_number || undefined,
      payer_id: payment.payer_id || undefined,
      notes: payment.notes || undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPayment) {
        const updateData: PaymentUpdate = {
          amount: form.amount,
          payment_date: form.payment_date,
          payment_method: form.payment_method,
          check_number: form.check_number,
          reference_number: form.reference_number,
          notes: form.notes
        };
        await update_payment(editingPayment.id, updateData);
        setToast({ type: 'success', message: 'Payment updated successfully' });
      } else {
        await create_payment(form);
        setToast({ type: 'success', message: 'Payment recorded successfully' });
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (payment: PaymentResponse) => {
    if (!window.confirm(`Delete this payment of ${formatCurrency(payment.amount)}?`)) return;
    try {
      await delete_payment(payment.id);
      setToast({ type: 'success', message: 'Payment deleted' });
      loadData(filters);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'reference_number', header: 'Reference', render: v => v || '—' },
    { key: 'claim_number', header: 'Claim #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'payment_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'amount', header: 'Amount', render: v => <span className="currency">{formatCurrency(v as number)}</span> },
    { key: 'payment_type', header: 'Type', render: v => <span className={`pill ${v}`}>{v as string}</span> },
    { key: 'payment_method', header: 'Method', render: v => <span style={{ textTransform: 'uppercase' }}>{v as string}</span> },
    {
      key: 'id' as keyof PaymentResponse,
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <p className="page-subtitle">Track and manage payment records</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Record Payment
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search by reference or check #..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Payment Type</label>
          <select className="select" value={filters.payment_type || ''} onChange={e => setFilters(f => ({ ...f, payment_type: e.target.value as PaymentListParams['payment_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <DataTable data={payments} columns={columns} keyExtractor={row => row.id} />
          <div className="pagination">
            <span className="pagination-info">Showing {payments.length} of {total} payments</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={payments.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPayment ? 'Edit Payment' : 'Record Payment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Claim<span className="required">*</span></label>
                    <select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))} required disabled={!!editingPayment}>
                      <option value="">Select Claim</option>
                      {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.patient_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount<span className="required">*</span></label>
                    <input type="number" className="form-input" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} step="0.01" min="0" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date<span className="required">*</span></label>
                    <input type="date" className="form-input" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Type<span className="required">*</span></label>
                    <select className="form-select" value={form.payment_type} onChange={e => setForm(f => ({ ...f, payment_type: e.target.value as PaymentCreate['payment_type'] }))} required disabled={!!editingPayment}>
                      {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={form.payment_method || ''} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as PaymentCreate['payment_method'] || undefined }))}>
                      <option value="">Select Method</option>
                      {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Check Number</label>
                    <input type="text" className="form-input" value={form.check_number || ''} onChange={e => setForm(f => ({ ...f, check_number: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Number</label>
                    <input type="text" className="form-input" value={form.reference_number || ''} onChange={e => setForm(f => ({ ...f, reference_number: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Payer</label>
                    <select className="form-select" value={form.payer_id || ''} onChange={e => setForm(f => ({ ...f, payer_id: e.target.value || undefined }))} disabled={!!editingPayment}>
                      <option value="">Select Payer</option>
                      {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default PaymentsPage;