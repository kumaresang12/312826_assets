import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_daily_report, get_classes, get_students } from '../api-client';
import type { DailyReport, Class } from '../types';

export default function DailyPage() {
  const navigate = useNavigate();
  const [report, setReport] = useState<DailyReport | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalClasses, setTotalClasses] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [reportResponse, classesResponse, studentsResponse] = await Promise.all([
        get_daily_report(today),
        get_classes(),
        get_students()
      ]);
      
      setReport(reportResponse as DailyReport);
      setClasses(classesResponse.classes);
      setTotalClasses(classesResponse.classes.length);
      setTotalStudents(studentsResponse.students.length);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">School attendance overview for {new Date().toLocaleDateString()}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{totalStudents}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/classes')}>
          <div className="stat-value">{totalClasses}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-value">{report?.summary?.present_count || 0}</div>
          <div className="stat-label">Present Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/attendance')}>
          <div className="stat-value">{report?.summary?.absent_count || 0}</div>
          <div className="stat-label">Absent Today</div>
        </div>
      </div>

      {report && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Today's Attendance Summary</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/attendance')}
              >
                Mark Attendance
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/reports')}
              >
                View Reports
              </button>
            </div>
          </div>
          <div className="card-content">
            {report.summary && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Overall Summary</h3>
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {report.summary.total_students || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Total Students</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                      {report.summary.present_count || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Present</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--danger)' }}>
                      {report.summary.absent_count || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Absent</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {((report.summary.attendance_rate || 0) * 100).toFixed(1)}%
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Attendance Rate</div>
                  </div>
                </div>
              </div>
            )}

            {report.class_reports && report.class_reports.length > 0 && (
              <div>
                <h3 style={{ marginBottom: '1rem' }}>Class Breakdown</h3>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Teacher</th>
                        <th>Total</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.class_reports.map((classReport, index) => (
                        <tr key={index}>
                          <td>{classReport.class_name}</td>
                          <td>{classReport.teacher_name}</td>
                          <td>{classReport.total_students}</td>
                          <td>
                            <span className="badge badge-success">
                              {classReport.present_count}
                            </span>
                          </td>
                          <td>
                            <span className="badge badge-danger">
                              {classReport.absent_count}
                            </span>
                          </td>
                          <td>
                            {((classReport.attendance_rate || 0) * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}