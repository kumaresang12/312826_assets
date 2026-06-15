import React, { useState } from 'react';
import { export_students, export_attendance_summary, list_classes } from '../api-client';
import type { Class } from '../types';
const ExportPage: React.FC = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [studentExport, setStudentExport] = useState({ class_id: '', status: '' });
  const [attendanceExport, setAttendanceExport] = useState({ class_id: '', date_from: '', date_to: '' });
  const [loading, setLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  React.useEffect(() => {
    const load = async () => {
      try {
        const res = await list_classes({ page_size: 100 });
        setClasses(res.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleStudentExport = async () => {
    setLoading('students');
    try {
      const blob = await export_students({
        class_id: studentExport.class_id || undefined,
        status: studentExport.status || undefined
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Student export downloaded');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setLoading(null);
    }
  };
  const handleAttendanceExport = async () => {
    if (!attendanceExport.date_from || !attendanceExport.date_to) {
      showToast('Please select date range');
      return;
    }
    setLoading('attendance');
    try {
      const blob = await export_attendance_summary({
        class_id: attendanceExport.class_id || undefined,
        date_from: attendanceExport.date_from,
        date_to: attendanceExport.date_to
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-summary.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      showToast('Attendance export downloaded');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setLoading(null);
    }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Export Data</h1>
          <p className="page-subtitle">Download student and attendance data</p>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Export Students</h3>
          <div className="input-group" style={{ marginBottom: '16px' }}>
            <label className="input-label">Filter by Class</label>
            <select className="input" value={studentExport.class_id} onChange={(e) => setStudentExport({ ...studentExport, class_id: e.target.value })}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: '20px' }}>
            <label className="input-label">Filter by Status</label>
            <select className="input" value={studentExport.status} onChange={(e) => setStudentExport({ ...studentExport, status: e.target.value })}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="graduated">Graduated</option>
              <option value="transferred">Transferred</option>
            </select>
          </div>
          <button className="btn btn-primary" onClick={handleStudentExport} disabled={loading === 'students'}>
            {loading === 'students' ? <span className="loading-spinner" /> : 'Download Students CSV'}
          </button>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Export Attendance Summary</h3>
          <div className="input-group" style={{ marginBottom: '16px' }}>
            <label className="input-label">Filter by Class</label>
            <select className="input" value={attendanceExport.class_id} onChange={(e) => setAttendanceExport({ ...attendanceExport, class_id: e.target.value })}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ marginBottom: '16px' }}>
            <label className="input-label">From Date <span className="required">*</span></label>
            <input type="date" className="input" value={attendanceExport.date_from} onChange={(e) => setAttendanceExport({ ...attendanceExport, date_from: e.target.value })} />
          </div>
          <div className="input-group" style={{ marginBottom: '20px' }}>
            <label className="input-label">To Date <span className="required">*</span></label>
            <input type="date" className="input" value={attendanceExport.date_to} onChange={(e) => setAttendanceExport({ ...attendanceExport, date_to: e.target.value })} />
          </div>
          <button className="btn btn-primary" onClick={handleAttendanceExport} disabled={loading === 'attendance'}>
            {loading === 'attendance' ? <span className="loading-spinner" /> : 'Download Attendance CSV'}
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default ExportPage;