import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { check_out } from '../api-client';
export default function CheckOutPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  const handleCheckOut = async () => {
    if (!employee.id) {
      setToast('No employee ID found');
      return;
    }
    setLoading(true);
    try {
      await check_out({ employee_id: employee.id });
      setToast('Checked out successfully');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Check Out</h1>
      </div>
      <div className="card checkin-section">
        <h2>Ready to Check Out?</h2>
        <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Click the button below to record your check-out time.</p>
        <button className="btn btn-primary btn-lg checkin-btn" style={{ marginTop: '2rem' }} onClick={handleCheckOut} disabled={loading}>
          {loading ? 'Checking out...' : '✓ Check Out Now'}
        </button>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}