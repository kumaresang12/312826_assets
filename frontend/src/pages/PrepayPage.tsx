import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan, prepay_loan } from '../api-client';
import type { LoanDetailResponse, PrepaymentRequest } from '../types';

export default function PrepayPage() {
  const { loanId } = useParams<{ loanId: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prepaying, setPrepaying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [prepayAmount, setPrepayAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState<PrepaymentRequest['payment_mode']>('NACH');

  useEffect(() => {
    const load = async () => {
      if (!loanId) return;
      try {
        const data = await get_loan(loanId);
        setLoan(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [loanId]);

  const handlePrepay = async () => {
    if (!loanId) return;
    setPrepaying(true);
    try {
      const req: PrepaymentRequest = { amount: prepayAmount, payment_mode: paymentMode };
      await prepay_loan(loanId, req);
      setToast('Prepayment processed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPrepaying(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!loan) return <div className="error">Loan not found</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Loan Details</h1>
      </div>
      <div className="detail-card">
        <p><strong>ID:</strong> {loan.id}</p>
        <p><strong>Amount:</strong> {loan.principal_amount}</p>
        <p><strong>Interest Rate:</strong> {loan.interest_rate}%</p>
        <p><strong>Tenure:</strong> {loan.tenure_months} months</p>
        <p><strong>Status:</strong> {loan.status}</p>
        <p><strong>EMI Amount:</strong> {loan.emi_amount}</p>
        <p><strong>Outstanding:</strong> {loan.outstanding_amount}</p>
      </div>
      <div className="actions">
        <button onClick={() => navigate(`/loans/${loanId}/status-history`)} className="btn btn-secondary">View Status History</button>
        <div className="prepay-form">
          <input type="number" placeholder="Prepay Amount" value={prepayAmount} onChange={e => setPrepayAmount(Number(e.target.value))} />
          <select value={paymentMode} onChange={e => setPaymentMode(e.target.value as PrepaymentRequest['payment_mode'])}>
            <option value="NACH">NACH</option>
            <option value="UPI">UPI</option>
            <option value="NETBANKING">NETBANKING</option>
            <option value="CASH">CASH</option>
            <option value="CHEQUE">CHEQUE</option>
          </select>
          <button onClick={handlePrepay} disabled={prepaying} className="btn btn-primary">
            {prepaying ? 'Processing...' : 'Prepay'}
          </button>
        </div>
      </div>
    </div>
  );
}