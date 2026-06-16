import { useState, useEffect } from 'react';
import { get_course_attendance_summary } from '../api-client';
import type { CourseAttendanceSummary } from '../types';
export default function CourseAttendancePage() {
  const [data, setData] = useState<CourseAttendanceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_course_attendance_summary();
        setData(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Course Attendance Summary</h1>
      </div>
      {data.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3 className="empty-title">No data available</h3>
          <p className="empty-text">Record attendance to see course summaries</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Course Code</th>
                <th>Course Name</th>
                <th>Enrolled</th>
                <th>Avg. Attendance</th>
                <th>Sessions</th>
              </tr>
            </thead>
            <tbody>
              {data.map(c => (
                <tr key={c.course_id}>
                  <td>{c.course_code}</td>
                  <td>{c.course_name}</td>
                  <td>{c.enrolled_count}</td>
                  <td style={{ color: c.average_attendance_rate >= 75 ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                    {c.average_attendance_rate.toFixed(1)}%
                  </td>
                  <td>{c.total_sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}