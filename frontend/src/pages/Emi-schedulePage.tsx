import { useState, useEffect } from 'react';
import { get_loan_emi_schedule } from '../api-client';
import type { EMIScheduleResponse } from '../types';

interface EmiSchedulePageProps {
  loanId: string;
  onClose: () => void;
}

export default function EmiSchedulePage({ loanId, onClose }: EmiSchedulePageProps) {
  const [schedule, setSchedule] = useState<EMIScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSchedule = async () => {
      try {
        setLoading(true);
        const response = await get_loan_emi_schedule(loanId);
        setSchedule(response);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadSchedule();
  }, [loanId]);

  if (loading) {
    return <div className="loading">Loading EMI schedule...</div>;
  }

  if (error) {
    return (
      <div className="page">
        <div className="toast error">{error}</div>
        <button className="btn btn-secondary" onClick={onClose}>
          Back
        </button>
      </div>
    );
  }

  if (!schedule) {
    return <div className="empty-state">No EMI schedule found.</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">EMI Schedule</h1>
        <button className="btn btn-secondary" onClick={onClose}>
          Back
        </button>
      </div>

      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Installment #</th>
                <th>Due Date</th>
                <th>EMI Amount</th>
                <th>Principal</th>
                <th>Interest</th>
                <th>Outstanding Balance</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {schedule.schedule.map((installment) => (
                <tr key={installment.installment_number}>
                  <td>{installment.installment_number}</td>
                  <td>{new Date(installment.due_date).toLocaleDateString()}</td>
                  <td>₹{installment.emi_amount.toLocaleString('en-IN')}</td>
                  <td>₹{installment.principal.toLocaleString('en-IN')}</td>
                  <td>₹{installment.interest.toLocaleString('en-IN')}</td>
                  <td>₹{installment.outstanding_balance.toLocaleString('en-IN')}</td>
                  <td>
                    {installment.payment_status && (
                      <span className={`status-pill status-${installment.payment_status}`}>
                        {installment.payment_status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}