import React, { useState, useEffect } from 'react';
import { get_attendance_trends } from '../api-client';
import type { AttendanceTrendsResponse, TrendPeriod } from '../types';
import { TREND_PERIOD_OPTIONS } from '../types';
function AttendanceTrendsPage() {
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [period, setPeriod] = useState<TrendPeriod>('weekly');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_attendance_trends({ period });
        setTrends(res);
      } catch (e) {
        setToast({ message: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Trends</h1>
          <p className="page-subtitle">View attendance patterns over time</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {TREND_PERIOD_OPTIONS.map(p => (
            <button key={p} className={`btn ${period === p ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPeriod(p)}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-container">
        <div className="chart-header">
          <h3 className="chart-title">Attendance Rate - {period.charAt(0).toUpperCase() + period.slice(1)}</h3>
          <div className="chart-legend">
            <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--primary)' }}></div> Attendance Rate</div>
          </div>
        </div>
        {loading ? (
          <div className="loading-spinner"><div className="spinner"></div></div>
        ) : trends && trends.data_points.length > 0 ? (
          <>
            <div className="trend-bars" style={{ height: '300px' }}>
              {trends.data_points.map((dp, i) => {
                const height = (dp.attendance_rate / 100) * 280;
                return (
                  <div key={i} className="trend-bar" style={{ height: `${height}px` }} title={`${dp.date}: ${dp.attendance_rate.toFixed(1)}% (${dp.present_count}/${dp.total_count})`}>
                    <span className="trend-bar-label">{dp.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
            <div className="data-table" style={{ marginTop: '32px' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Attendance Rate</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.data_points.map((dp, i) => (
                    <tr key={i}>
                      <td>{dp.date}</td>
                      <td>{dp.attendance_rate.toFixed(1)}%</td>
                      <td>{dp.present_count}</td>
                      <td>{dp.absent_count}</td>
                      <td>{dp.total_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <div className="empty-title">No trend data available</div>
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default AttendanceTrendsPage;