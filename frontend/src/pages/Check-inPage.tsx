import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { check_in } from '../api-client';
export default function CheckInPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  const handleCheckIn = async () => {
    if (!employee.id) {
      setToast('No employee ID found');
      return;
    }
    setLoading(true);
    try {
      await check_in({ employee_id: employee.id });
      setToast('Checked in successfully');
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
        <h1 className="page-title">Check In</h1>
      </div>
      <div className="card checkin-section">
        <h2>Ready to Check In?</h2>
        <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Click the button below to record your check-in time.</p>
        <button className="btn btn-success btn-lg checkin-btn" style={{ marginTop: '2rem' }} onClick={handleCheckIn} disabled={loading}>
          {loading ? 'Checking in...' : '✓ Check In Now'}
        </button>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}