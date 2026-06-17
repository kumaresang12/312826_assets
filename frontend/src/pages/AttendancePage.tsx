import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_class_sections, list_class_section_students, create_bulk_attendance } from '../api-client';
import type { ClassSectionResponse, StudentResponse, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const preselectedClass = searchParams.get('class_section_id');
  const [classSections, setClassSections] = useState<ClassSectionResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(preselectedClass || '');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState<Record<string, { status: AttendanceStatus | ''; remarks: string }>>({});
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_class_sections({ page_size: 100 });
        setClassSections(res.items);
        if (preselectedClass) loadStudents(preselectedClass);
      } catch (e) { showToast('error', (e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [preselectedClass]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const loadStudents = async (classId: string) => {
    if (!classId) { setStudents([]); setAttendance({}); return; }
    setLoadingStudents(true);
    try {
      const res = await list_class_section_students(classId);
      setStudents(res.items);
      const initial: Record<string, { status: AttendanceStatus | ''; remarks: string }> = {};
      res.items.forEach(s => { initial[s.id] = { status: '', remarks: '' }; });
      setAttendance(initial);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setLoadingStudents(false); }
  };
  const handleClassChange = (classId: string) => {
    setSelectedClass(classId);
    loadStudents(classId);
  };
  const updateAttendance = (studentId: string, field: 'status' | 'remarks', value: string) => {
    setAttendance(a => ({ ...a, [studentId]: { ...a[studentId], [field]: value } }));
  };
  const markAll = (status: AttendanceStatus) => {
    setAttendance(a => {
      const updated = { ...a };
      Object.keys(updated).forEach(id => { updated[id] = { ...updated[id], status }; });
      return updated;
    });
  };
  const clearAll = () => {
    setAttendance(a => {
      const updated = { ...a };
      Object.keys(updated).forEach(id => { updated[id] = { status: '', remarks: '' }; });
      return updated;
    });
  };
  const handleSubmit = async () => {
    const unmarked = Object.entries(attendance).filter(([_, v]) => !v.status);
    if (unmarked.length > 0) { showToast('error', `${unmarked.length} students not marked`); return; }
    if (!selectedClass) { showToast('error', 'Please select a class'); return; }
    setSubmitting(true);
    try {
      const records: BulkAttendanceRecord[] = Object.entries(attendance).map(([studentId, data]) => ({
        student_id: studentId,
        status: data.status as AttendanceStatus,
        remarks: data.remarks || null,
      }));
      await create_bulk_attendance({ class_section_id: selectedClass, date, records });
      showToast('success', 'Attendance submitted successfully');
      clearAll();
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSubmitting(false); }
  };
  const summary = Object.values(attendance).reduce((acc, v) => {
    if (v.status) acc[v.status] = (acc[v.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="attendance-form">
            <div className="attendance-header">
              <div className="form-group">
                <label className="form-label">Class Section *</label>
                <select className="form-select" value={selectedClass} onChange={e => handleClassChange(e.target.value)}>
                  <option value="">Select Class</option>
                  {classSections.map(cs => <option key={cs.id} value={cs.id}>Class {cs.class_name} - {cs.section} ({cs.academic_year})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              {students.length > 0 && (
                <div className="bulk-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => markAll('present')}>Mark All Present</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => markAll('absent')}>Mark All Absent</button>
                  <button className="btn btn-secondary btn-sm" onClick={clearAll}>Clear All</button>
                </div>
              )}
            </div>
            {loadingStudents ? (
              <div className="loading"><div className="spinner"></div></div>
            ) : students.length === 0 ? (
              <div className="empty-state"><p>{selectedClass ? 'No students in this class' : 'Select a class to load students'}</p></div>
            ) : (
              <>
                <div className="attendance-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Roll Number</th>
                        <th>Name</th>
                        <th>Status</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map(student => (
                        <tr key={student.id}>
                          <td>{student.roll_number}</td>
                          <td>{student.name}</td>
                          <td>
                            <select className="form-select" value={attendance[student.id]?.status || ''} onChange={e => updateAttendance(student.id, 'status', e.target.value)}>
                              <option value="">Select</option>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                          <td>
                            <input className="form-input" placeholder="Remarks" value={attendance[student.id]?.remarks || ''} onChange={e => updateAttendance(student.id, 'remarks', e.target.value)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="attendance-summary">
                  <div className="summary-item"><span className="summary-dot present"></span> Present: {summary.present || 0}</div>
                  <div className="summary-item"><span className="summary-dot absent"></span> Absent: {summary.absent || 0}</div>
                  <div className="summary-item"><span className="summary-dot leave"></span> Leave: {summary.leave || 0}</div>
                  <div className="summary-item"><span className="summary-dot half_day"></span> Half Day: {summary.half_day || 0}</div>
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Attendance'}</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}