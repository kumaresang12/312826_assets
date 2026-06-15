import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_loan, get_emi_schedule, list_loan_payments, record_payment, prepay_loan } from '../api-client';
import type { LoanResponse, EMIScheduleItemResponse, PaymentResponse, PaymentCreate, PrepaymentRequest, EmiStatus, PaymentMode, PrepaymentType } from '../types';
import { PAYMENT_MODE_OPTIONS, PREPAYMENT_TYPE_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const getEmiStatusPill = (status: EmiStatus) => {
  const colors: Record<EmiStatus, string> = { upcoming: 'pill-gray', due: 'pill-yellow', paid: 'pill-green', partially_paid: 'pill-orange', overdue: 'pill-red' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
export default function EmiSchedulePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanResponse | null>(null);
  const [schedule, setSchedule] = useState<EMIScheduleItemResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'details' | 'emi' | 'payments'>('details');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPrepayModal, setShowPrepayModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ amount: 0, payment_mode: 'neft', payment_date: new Date().toISOString().split('T')[0] });
  const [prepayForm, setPrepayForm] = useState<PrepaymentRequest>({ amount: 0, prepayment_type: 'partial', payment_mode: 'neft' });
  const [selectedEmi, setSelectedEmi] = useState<EMIScheduleItemResponse | null>(null);
  const [notesInput, setNotesInput] = useState('');
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [loanData, scheduleData, paymentsData] = await Promise.all([
        get_loan(id),
        get_emi_schedule(id),
        list_loan_payments(id)
      ]);
      setLoan(loanData);
      setSchedule(scheduleData.items || scheduleData as unknown as EMIScheduleItemResponse[]);
      setPayments(paymentsData.items || paymentsData as unknown as PaymentResponse[]);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleRecordPayment = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await record_payment(id, paymentForm);
      setToast('Payment recorded successfully');
      setShowPaymentModal(false);
      setPaymentForm({ amount: 0, payment_mode: 'neft', payment_date: new Date().toISOString().split('T')[0] });
      setNotesInput('');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handlePrepay = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await prepay_loan(id, prepayForm);
      setToast('Prepayment processed successfully');
      setShowPrepayModal(false);
      setPrepayForm({ amount: 0, prepayment_type: 'partial', payment_mode: 'neft' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openPaymentForEmi = (emi: EMIScheduleItemResponse) => {
    setSelectedEmi(emi);
    setPaymentForm(prev => ({ ...prev, amount: emi.emi_amount - emi.paid_amount, payment_date: new Date().toISOString().split('T')[0] }));
    setNotesInput('');
    setShowPaymentModal(true);
  };
  const emiColumns: Column<EMIScheduleItemResponse>[] = [
    { key: 'emi_number', header: '#' },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'emi_amount', header: 'EMI Amount', render: (v) => formatCurrency(v as number) },
    { key: 'principal_component', header: 'Principal', render: (v) => formatCurrency(v as number) },
    { key: 'interest_component', header: 'Interest', render: (v) => formatCurrency(v as number) },
    { key: 'paid_amount', header: 'Paid', render: (v) => formatCurrency(v as number) },
    { key: 'opening_balance', header: 'Balance After', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => getEmiStatusPill(v as EmiStatus) },
    { key: 'emi_number', header: 'Actions', render: (_, row) => (
      row.status !== 'paid' ? <button className="btn btn-sm" onClick={() => openPaymentForEmi(row)}>Pay</button> : null
    )}
  ];
  const paymentColumns: Column<PaymentResponse>[] = [
    { key: 'payment_date', header: 'Date', render: (v) => formatDate(v as string) },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'payment_mode', header: 'Mode', render: (v) => (v as string).replace('_', ' ') },
    { key: 'payment_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'id', header: 'Reference', render: (_, row) => row.id.slice(0, 8) },
    { key: 'created_at', header: 'Recorded', render: (v) => formatDate(v as string) }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!loan) return <div className="empty-state">Loan not found</div>;
  const paidEmis = schedule.filter(e => e.status === 'paid').length;
  const totalEmis = schedule.length;
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Loan: {loan.id}</h1>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>Record Payment</button>
          <button className="btn btn-secondary" onClick={() => setShowPrepayModal(true)}>Prepay</button>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Loan Details</button>
        <button className={`tab ${tab === 'emi' ? 'active' : ''}`} onClick={() => setTab('emi')}>EMI Schedule ({totalEmis})</button>
        <button className={`tab ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>Payments ({payments.length})</button>
      </div>
      {tab === 'details' && (
        <div className="details-grid">
          <div className="detail-card">
            <h3>Loan Information</h3>
            <div className="detail-row"><span>Loan ID</span><span>{loan.id}</span></div>
            <div className="detail-row"><span>Status</span><span className={`pill pill-${loan.status === 'active' ? 'green' : loan.status === 'closed' ? 'gray' : 'yellow'}`}>{loan.status}</span></div>
            <div className="detail-row"><span>Principal Amount</span><span>{formatCurrency(loan.principal_amount)}</span></div>
            <div className="detail-row"><span>Interest Rate</span><span>{loan.interest_rate}% p.a.</span></div>
            <div className="detail-row"><span>Tenure</span><span>{loan.tenure_months} months</span></div>
            <div className="detail-row"><span>EMI Amount</span><span>{formatCurrency(loan.emi_amount)}</span></div>
            <div className="detail-row"><span>Disbursement Date</span><span>{formatDate(loan.disbursement_date)}</span></div>
            <div className="detail-row"><span>First EMI Date</span><span>{formatDate(loan.first_emi_date)}</span></div>
          </div>
          <div className="detail-card">
            <h3>Payment Progress</h3>
            <div className="detail-row"><span>Total Paid</span><span>{formatCurrency(totalPaid)}</span></div>
            <div className="detail-row"><span>Outstanding</span><span>{formatCurrency(loan.outstanding_principal)}</span></div>
            <div className="detail-row"><span>EMIs Paid</span><span>{paidEmis} / {totalEmis}</span></div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${totalEmis > 0 ? (paidEmis / totalEmis) * 100 : 0}%` }}></div>
            </div>
          </div>
          <div className="detail-card">
            <h3>Borrower</h3>
            <div className="detail-row"><span>Application ID</span><span>{loan.application_id}</span></div>
            <div className="detail-row"><span>Created</span><span>{formatDate(loan.created_at)}</span></div>
          </div>
        </div>
      )}
      {tab === 'emi' && (
        <DataTable<EMIScheduleItemResponse> data={schedule} columns={emiColumns} />
      )}
      {tab === 'payments' && (
        payments.length === 0 ? <div className="empty-state">No payments recorded yet</div> :
        <DataTable<PaymentResponse> data={payments} columns={paymentColumns} />
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Record Payment</h2>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {selectedEmi && <p className="modal-info">EMI #{selectedEmi.emi_number} - Due: {formatDate(selectedEmi.due_date)}</p>}
              <div className="form-group">
                <label>Amount *</label>
                <input type="number" value={paymentForm.amount} onChange={e => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} min="0" step="0.01" />
              </div>
              <div className="form-group">
                <label>Payment Date *</label>
                <input type="date" value={paymentForm.payment_date} onChange={e => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Payment Mode *</label>
                <select value={paymentForm.payment_mode} onChange={e => setPaymentForm({ ...paymentForm, payment_mode: e.target.value as PaymentMode })}>
                  {PAYMENT_MODE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <input type="text" value={notesInput} onChange={e => setNotesInput(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting || paymentForm.amount <= 0}>
                {submitting ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showPrepayModal && (
        <div className="modal-overlay" onClick={() => setShowPrepayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Prepay Loan</h2>
              <button className="modal-close" onClick={() => setShowPrepayModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="modal-info">Outstanding Principal: {formatCurrency(loan.outstanding_principal)}</p>
              <div className="form-group">
                <label>Prepayment Amount *</label>
                <input type="number" value={prepayForm.amount} onChange={e => setPrepayForm({ ...prepayForm, amount: Number(e.target.value) })} min="0" max={loan.outstanding_principal} step="0.01" />
              </div>
              <div className="form-group">
                <label>Prepayment Type *</label>
                <select value={prepayForm.prepayment_type} onChange={e => setPrepayForm({ ...prepayForm, prepayment_type: e.target.value as PrepaymentType })}>
                  {PREPAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Payment Mode *</label>
                <select value={prepayForm.payment_mode} onChange={e => setPrepayForm({ ...prepayForm, payment_mode: e.target.value as PaymentMode })}>
                  {PAYMENT_MODE_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPrepayModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handlePrepay} disabled={submitting || prepayForm.amount <= 0}>
                {submitting ? 'Processing...' : 'Process Prepayment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}