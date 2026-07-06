import { useState } from 'react';
import { scan_qr_attendance } from '../api-client';

export default function QrScanPage() {
  const [scannedToken, setScannedToken] = useState('');
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleScanAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedToken || !studentId) return;

    try {
      setLoading(true);
      await scan_qr_attendance({
        token: scannedToken,
        student_id: studentId
      });
      setToast('Attendance marked successfully via QR scan!');
      setScannedToken('');
      setStudentId('');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1>QR Code Attendance</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Scan QR Code</h2>
        </div>
        <div className="card-content">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ 
              width: '200px', 
              height: '200px', 
              border: '2px dashed var(--gray-300)', 
              margin: '0 auto 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--gray-50)',
              borderRadius: '8px'
            }}>
              <div>
                <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📱</div>
                <p style={{ color: 'var(--gray-600)' }}>Camera Scanner</p>
              </div>
            </div>
            <p style={{ color: 'var(--gray-600)' }}>
              Point your camera at the QR code displayed by your teacher
            </p>
          </div>

          <form onSubmit={handleScanAttendance}>
            <div className="form-group">
              <label className="form-label">Scanned Token</label>
              <input
                className="form-input"
                value={scannedToken}
                onChange={(e) => setScannedToken(e.target.value)}
                placeholder="Token will appear here after scanning"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Student ID</label>
              <input
                className="form-input"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Enter your student ID"
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !scannedToken || !studentId}
            >
              {loading ? 'Marking Attendance...' : 'Mark Attendance'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}