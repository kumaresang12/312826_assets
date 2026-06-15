import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_trends } from '../api-client';
import type { AttendanceTrendsResponse, Period } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function AttendanceTrendsPage() {
  const navigate = useNavigate();
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [period, setPeriod] = useState<Period>('month');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_attendance_trends({ period });
        setTrends(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Trends</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Period: {trends?.start_date} to {trends?.end_date}</h3>
          <select className="form-select" style={{ width: 'auto' }} value={period} onChange={e => setPeriod(e.target.value as Period)}>
            {PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="card-body">
          <div className="mb-3">
            <span className="stat-value">{trends?.average_attendance_percentage?.toFixed(1)}%</span>
            <span className="stat-label"> Average Attendance</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', height: '250px', gap: '4px', overflowX: 'auto' }}>
            {trends?.data_points.map((dp, i) => (
              <div key={i} style={{ flex: '0 0 40px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: '100%',
                  height: `${dp.attendance_percentage * 2}px`,
                  background: dp.attendance_percentage >= 90 ? 'var(--color-success)' : dp.attendance_percentage >= 75 ? 'var(--color-warning)' : 'var(--color-error)',
                  borderRadius: '4px 4px 0 0',
                  minHeight: '10px'
                }} title={`${dp.date}: ${dp.attendance_percentage.toFixed(1)}%`} />
                <span className="text-muted" style={{ fontSize: '9px', marginTop: '4px', writingMode: 'vertical-rl' }}>{dp.date.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}