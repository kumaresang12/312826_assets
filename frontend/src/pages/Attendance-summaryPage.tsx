import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_summary_report } from '../api-client';
import type { AttendanceSummaryReport } from '../types';

function AttendanceSummaryPage() {
  const navigate = useNavigate();
  const [report, setReport] = useState<AttendanceSummaryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return date.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await get_attendance_summary_report({
        date_from: dateFrom,
        date_to: dateTo,
        format: 'json'
      });
      setReport(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [dateFrom, dateTo]);

  const handleRefresh = () => {
    loadReport();
  };

  const getTotalStats = () => {
    if (!report) return { totalHours: 0, totalOvertime: 0, totalPresent: 0, totalAbsent: 0, totalLate: 0 };
    
    return report.summary_by_employee.reduce((acc, emp) => ({
      totalHours: acc.totalHours + emp.total_hours,
      totalOvertime: acc.totalOvertime + emp.overtime_hours,
      totalPresent: acc.totalPresent + emp.days_present,
      totalAbsent: acc.totalAbsent + emp.days_absent,
      totalLate: acc.totalLate + emp.late_count
    }), { totalHours: 0, totalOvertime: 0, totalPresent: 0, totalAbsent: 0, totalLate: 0 });
  };

  const stats = getTotalStats();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Attendance summary and system overview</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Attendance Overview</h2>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <input
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <span>to</span>
              <input
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
              <button className="btn btn-secondary" onClick={handleRefresh}>
                Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="card-content">
          {loading ? (
            <div className="empty-state">
              <div className="loading-spinner"></div>
              <p>Loading attendance data...</p>
            </div>
          ) : report ? (
            <>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{report.total_employees}</div>
                  <div className="stat-label">Total Employees</div>
                </div>
                
                <div 
                  className="stat-card" 
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate('/attendance')}
                >
                  <div className="stat-value">{stats.totalHours.toFixed(1)}</div>
                  <div className="stat-label">Total Hours Worked</div>
                </div>

                <div className="stat-card">
                  <div className="stat-value">{stats.totalOvertime.toFixed(1)}</div>
                  <div className="stat-label">Overtime Hours</div>
                </div>

                <div className="stat-card">
                  <div className="stat-value">{stats.totalPresent}</div>
                  <div className="stat-label">Days Present</div>
                </div>

                <div className="stat-card">
                  <div className="stat-value">{stats.totalAbsent}</div>
                  <div className="stat-label">Days Absent</div>
                </div>

                <div className="stat-card">
                  <div className="stat-value">{stats.totalLate}</div>
                  <div className="stat-label">Late Arrivals</div>
                </div>
              </div>

              <div className="card" style={{ marginTop: '2rem' }}>
                <div className="card-header">
                  <h3 className="card-title">Employee Summary</h3>
                </div>
                <div className="card-content">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Department</th>
                        <th>Total Hours</th>
                        <th>Overtime Hours</th>
                        <th>Days Present</th>
                        <th>Days Absent</th>
                        <th>Late Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.summary_by_employee.map((emp) => (
                        <tr key={emp.employee_id}>
                          <td>{emp.employee_name}</td>
                          <td>{emp.department}</td>
                          <td>{emp.total_hours.toFixed(2)}</td>
                          <td>{emp.overtime_hours.toFixed(2)}</td>
                          <td>{emp.days_present}</td>
                          <td>{emp.days_absent}</td>
                          <td>{emp.late_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p>No attendance data available for the selected date range.</p>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default AttendanceSummaryPage;