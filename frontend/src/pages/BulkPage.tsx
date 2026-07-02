import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bulk_mark_attendance } from '../api-client';
import type { AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function BulkPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ created: number; updated: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bulk_mark_attendance(id, { date, status });
      setResult({ created: res.records_created, updated: res.records_updated });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Mark Attendance</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/classes/${id}`)}>Back to Class</button>
      </div>
      <div className="card">
        <p style={{ marginBottom: '1rem' }}>Mark all students in this class with the same status for a given date.</p>
        <div className="form-group">
          <label className="form-label">Date</label>
          <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus)}>
            {ATTENDANCE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Marking...' : 'Mark All'}
        </button>
        {error && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{error}</p>}
        {result && (
          <p style={{ marginTop: '1rem' }} className="rate-good">
            Created: {result.created}, Updated: {result.updated}
          </p>
        )}
      </div>
    </div>
  );
}