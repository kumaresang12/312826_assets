import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { list_attendance_records, get_class_attendance, bulk_mark_attendance, correct_attendance, list_grades, list_sections, get_attendance_record, get_student, get_student_attendance } from '../api-client';
import type { AttendanceRecordResponse, ClassAttendanceResponse, AttendanceListParams, GradeResponse, SectionResponse, StudentAttendanceEntry, AttendanceStatus, StudentResponse, StudentAttendanceResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AttendancePage() {
  const navigate = useNavigate();
  const { studentId, attendanceId } = useParams();
  const [searchParams] = useSearchParams();
  const isHistory = window.location.pathname.includes('/history');
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classData, setClassData] = useState<ClassAttendanceResponse | null>(null);
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendanceResponse | null>(null);
  const [singleRecord, setSingleRecord] = useState<AttendanceRecordResponse | null>(null);
  const [grades, setGrades] = useState<GradeResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [filters, setFilters] = useState<AttendanceListParams>({ status: searchParams.get('status') as AttendanceStatus || undefined });
  const [attendanceState, setAttendanceState] = useState<Record<string, { status: AttendanceStatus | 'unmarked'; notes: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [correctionModal, setCorrectionModal] = useState<AttendanceRecordResponse | null>(null);
  const [correctionForm, setCorrectionForm] = useState({ status: 'present' as AttendanceStatus, correction_reason: '', notes: '' });

  useEffect(() => {
    const load = async () => {
      const [g, s] = await Promise.all([list_grades(), list_sections()]);
      setGrades(g);
      setSections(s);
      if (g.length > 0 && !studentId && !attendanceId && !isHistory) {
        setSelectedGrade(g[0].name);
        const firstSection = s.find(sec => sec.grade_id === g[0].id);
        if (firstSection) setSelectedSection(firstSection.name);
      }
    };
    load();
  }, [studentId, attendanceId, isHistory]);

  const loadClassAttendance = useCallback(async () => {
    if (!selectedGrade || !selectedSection) return;
    setLoading(true);
    try {
      const data = await get_class_attendance(selectedDate, selectedGrade, selectedSection);
      setClassData(data);
      const state: Record<string, { status: AttendanceStatus | 'unmarked'; notes: string }> = {};
      data.students.forEach(s => { state[s.student_id] = { status: s.status, notes: s.notes || '' }; });
      setAttendanceState(state);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedGrade, selectedSection]);

  useEffect(() => {
    if (studentId) {
      const load = async () => {
        setLoading(true);
        try {
          const [s, a] = await Promise.all([get_student(studentId), get_student_attendance(studentId)]);
          setStudent(s);
          setStudentAttendance(a);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      load();
    } else if (attendanceId) {
      const load = async () => {
        setLoading(true);
        try {
          const r = await get_attendance_record(attendanceId);
          setSingleRecord(r);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      load();
    } else if (isHistory) {
      const load = async () => {
        setLoading(true);
        try {
          const res = await list_attendance_records(filters);
          setRecords(res.items);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      load();
    } else {
      loadClassAttendance();
    }
  }, [studentId, attendanceId, isHistory, filters, loadClassAttendance]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!classData) return;
    const students = classData.students;
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocusedIndex(i => Math.min(i + 1, students.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setFocusedIndex(i => Math.max(i - 1, 0)); }
    else if (['p', 'P'].includes(e.key)) { const s = students[focusedIndex]; setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], status: 'present' } })); }
    else if (['a', 'A'].includes(e.key)) { const s = students[focusedIndex]; setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], status: 'absent' } })); }
    else if (['l', 'L'].includes(e.key)) { const s = students[focusedIndex]; setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], status: 'late' } })); }
    else if (['v', 'V'].includes(e.key)) { const s = students[focusedIndex]; setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], status: 'leave' } })); }
  }, [classData, focusedIndex]);

  useEffect(() => {
    if (!studentId && !attendanceId && !isHistory) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [handleKeyDown, studentId, attendanceId, isHistory]);

  const handleMarkAllPresent = () => {
    if (!classData) return;
    const newState: Record<string, { status: AttendanceStatus; notes: string }> = {};
    classData.students.forEach(s => { newState[s.student_id] = { status: 'present', notes: attendanceState[s.student_id]?.notes || '' }; });
    setAttendanceState(newState);
  };

  const handleSubmit = async () => {
    if (!classData) return;
    setSubmitting(true);
    try {
      const recs = classData.students.filter(s => attendanceState[s.student_id]?.status !== 'unmarked').map(s => ({
        student_id: s.student_id,
        status: attendanceState[s.student_id].status as AttendanceStatus,
        notes: attendanceState[s.student_id].notes || undefined
      }));
      const res = await bulk_mark_attendance({ date: selectedDate, records: recs });
      setToast(`Attendance submitted: ${res.success_count} success, ${res.error_count} errors`);
      loadClassAttendance();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrection = async () => {
    if (!correctionModal) return;
    try {
      await correct_attendance(correctionModal.id, correctionForm);
      setToast('Attendance corrected');
      setCorrectionModal(null);
      if (isHistory) {
        const res = await list_attendance_records(filters);
        setRecords(res.items);
      }
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const filteredSections = selectedGrade ? sections.filter(s => grades.find(g => g.name === selectedGrade)?.id === s.grade_id) : sections;

  if (studentId && student) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Attendance History</h1>
          <p className="page-subtitle">{student.full_name} ({student.student_id_number})</p>
        </div>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back to Students</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/students/${studentId}/emergency-contacts`)}>Emergency Contacts</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/students/${studentId}/medical-info`)}>Medical Info</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/students/${studentId}/audit-log`)}>Audit Log</button>
        </div>
        {studentAttendance && (
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 24 }}>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-value">{studentAttendance.summary.total_days}</div>
              <div className="stat-label">Total Days</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{studentAttendance.summary.present_days}</div>
              <div className="stat-label">Present</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{studentAttendance.summary.absent_days}</div>
              <div className="stat-label">Absent</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{studentAttendance.summary.late_days}</div>
              <div className="stat-label">Late</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-value">{studentAttendance.summary.attendance_percentage.toFixed(1)}%</div>
              <div className="stat-label">Attendance Rate</div>
            </div>
          </div>
        )}
        {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : (
          <DataTable data={studentAttendance?.items || []} columns={[
            { key: 'date', header: 'Date' },
            { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
            { key: 'arrival_time', header: 'Arrival', render: (v) => v || '-' },
            { key: 'notes', header: 'Notes', render: (v) => v || '-' },
            { key: 'marked_by_name', header: 'Marked By' }
          ]} />
        )}
      </div>
    );
  }

  if (attendanceId && singleRecord) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Attendance Record</h1>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: 20 }}>← Back</button>
        <div className="card">
          <div className="info-grid">
            <div className="info-item"><div className="info-label">Date</div><div className="info-value">{singleRecord.date}</div></div>
            <div className="info-item"><div className="info-label">Student</div><div className="info-value">{singleRecord.student_name}</div></div>
            <div className="info-item"><div className="info-label">Status</div><div className="info-value"><span className={`pill pill-${singleRecord.status}`}>{singleRecord.status}</span></div></div>
            <div className="info-item"><div className="info-label">Marked By</div><div className="info-value">{singleRecord.marked_by_name}</div></div>
            {singleRecord.arrival_time && <div className="info-item"><div className="info-label">Arrival</div><div className="info-value">{singleRecord.arrival_time}</div></div>}
            {singleRecord.notes && <div className="info-item"><div className="info-label">Notes</div><div className="info-value">{singleRecord.notes}</div></div>}
            {singleRecord.is_corrected && <div className="info-item"><div className="info-label">Correction Reason</div><div className="info-value">{singleRecord.correction_reason}</div></div>}
          </div>
          <div style={{ marginTop: 20 }}>
            <button className="btn btn-primary" onClick={() => { setCorrectionModal(singleRecord); setCorrectionForm({ status: singleRecord.status, correction_reason: '', notes: singleRecord.notes || '' }); }}>Edit / Correct</button>
          </div>
        </div>
      </div>
    );
  }

  if (isHistory) {
    const columns: Column<AttendanceRecordResponse>[] = [
      { key: 'date', header: 'Date' },
      { key: 'student_name', header: 'Student' },
      { key: 'student_id_number', header: 'ID' },
      { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
      { key: 'arrival_time', header: 'Arrival', render: (v) => v || '-' },
      { key: 'notes', header: 'Notes', render: (v) => v || '-' },
      { key: 'marked_by_name', header: 'Marked By' },
      { key: 'id', header: 'Actions', render: (_, row) => (
        <button className="btn btn-ghost btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); setCorrectionModal(row); setCorrectionForm({ status: row.status, correction_reason: '', notes: row.notes || '' }); }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} width={16} height={16}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>
      )}
    ];
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Attendance History</h1>
          <p className="page-subtitle">View and manage attendance records</p>
        </div>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Date</label>
            <input className="filter-input" type="date" value={filters.date || ''} onChange={(e) => setFilters({ ...filters, date: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Grade</label>
            <select className="filter-input" value={filters.grade_level || ''} onChange={(e) => setFilters({ ...filters, grade_level: e.target.value || undefined })}>
              <option value="">All Grades</option>
              {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Section</label>
            <select className="filter-input" value={filters.section || ''} onChange={(e) => setFilters({ ...filters, section: e.target.value || undefined })}>
              <option value="">All Sections</option>
              {sections.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as AttendanceStatus || undefined })}>
              <option value="">All Statuses</option>
              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : (
          <DataTable data={records} columns={columns} onRowClick={(r) => navigate(`/attendance/${r.id}`)} />
        )}
        {correctionModal && (
          <div className="modal-overlay" onClick={() => setCorrectionModal(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Correct Attendance</h3>
                <button className="modal-close" onClick={() => setCorrectionModal(null)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="select" value={correctionForm.status} onChange={(e) => setCorrectionForm({ ...correctionForm, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input className="input" value={correctionForm.notes} onChange={(e) => setCorrectionForm({ ...correctionForm, notes: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Correction Reason</label>
                  <textarea className="textarea" value={correctionForm.correction_reason} onChange={(e) => setCorrectionForm({ ...correctionForm, correction_reason: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setCorrectionModal(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleCorrection}>Save Correction</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Select a class and mark attendance for {selectedDate}</p>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input className="filter-input" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <select className="filter-input" value={selectedGrade} onChange={(e) => { setSelectedGrade(e.target.value); setSelectedSection(''); }}>
            <option value="">Select Grade</option>
            {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Section</label>
          <select className="filter-input" value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)}>
            <option value="">Select Section</option>
            {filteredSections.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      </div>
      {classData && (
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 24 }}>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value">{classData.total_students}</div>
            <div className="stat-label">Total</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{classData.present_count}</div>
            <div className="stat-label">Present</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{classData.absent_count}</div>
            <div className="stat-label">Absent</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{classData.late_count}</div>
            <div className="stat-label">Late</div>
          </div>
          <div className="stat-card" style={{ cursor: 'default' }}>
            <div className="stat-value">{classData.unmarked_count}</div>
            <div className="stat-label">Unmarked</div>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary" onClick={handleMarkAllPresent} disabled={!classData}>Mark All Present</button>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={!classData || submitting}>{submitting ? 'Submitting...' : 'Submit Attendance'}</button>
      </div>
      <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 16 }}>Shortcuts: P=Present, A=Absent, L=Late, V=Leave, ↑↓=Navigate</p>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : classData ? (
        <div className="attendance-grid">
          {classData.students.map((s: StudentAttendanceEntry, idx: number) => (
            <div className={`attendance-row ${idx === focusedIndex ? 'focused' : ''}`} key={s.student_id} onClick={() => setFocusedIndex(idx)}>
              <div className="student-info">
                <div className="student-name">{s.student_name}</div>
                <div className="student-id">{s.student_id_number}</div>
              </div>
              <div className="status-buttons">
                {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                  <button key={status} className={`status-btn ${status} ${attendanceState[s.student_id]?.status === status ? 'selected' : ''}`} onClick={() => setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], status } }))}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
              <input className="input" style={{ width: 200 }} placeholder="Notes..." value={attendanceState[s.student_id]?.notes || ''} onChange={(e) => setAttendanceState(prev => ({ ...prev, [s.student_id]: { ...prev[s.student_id], notes: e.target.value } }))} />
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-title">Select a class</div>
            <div className="empty-text">Choose a grade and section to mark attendance.</div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}