import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_summary, list_classes } from '../api-client';
import type { ClassAttendanceSummary, Class } from '../types';
export default function AttendanceSummaryPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ClassAttendanceSummary[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const fetchData = async () => {
    setLoading(true);
    try {
      const [summaryRes, classRes] = await Promise.all([
        get_attendance_summary({ date, class_id: selectedClass || undefined }),
        list_classes({ page_size: 100 })
      ]);
      setSummary(summaryRes);
      setClasses(classRes.items);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, [date, selectedClass]);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Summary</h1>
          <p className="page-subtitle">Overview of attendance by class</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select className="select" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {summary.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <div className="empty-state-title">No data</div>
            <p className="empty-state-text">No attendance data for this date</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Grade</th>
                <th>Students</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Late</th>
                <th>Leave</th>
                <th>Rate</th>
                <th>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {summary.map(s => (
                <tr key={s.class_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/attendance?class_id=${s.class_id}&date=${date}`)}>
                  <td style={{ fontWeight: 500 }}>{s.class_name}</td>
                  <td>{s.grade_level}</td>
                  <td>{s.total_students}</td>
                  <td><span className="badge badge-green">{s.present}</span></td>
                  <td><span className="badge badge-red">{s.absent}</span></td>
                  <td><span className="badge badge-yellow">{s.late}</span></td>
                  <td><span className="badge badge-blue">{s.leave}</span></td>
                  <td>{s.attendance_rate.toFixed(1)}%</td>
                  <td><span className={`badge ${s.attendance_recorded ? 'badge-green' : 'badge-gray'}`}>{s.attendance_recorded ? 'Yes' : 'No'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}