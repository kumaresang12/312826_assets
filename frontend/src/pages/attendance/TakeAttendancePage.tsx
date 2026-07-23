import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Save, RefreshCw } from 'lucide-react';
import { api } from '../../api-client';
import type { Class, Student, AttendanceCreate, AttendanceStatus } from '../../types';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Avatar from '../../components/common/Avatar';

interface StudentRecord { student_id: string; status: AttendanceStatus; remarks: string; }

export default function TakeAttendancePage() {
  const { showToast } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<StudentRecord[]>([]);

  useEffect(() => { fetchClasses(); }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) fetchStudents();
  }, [selectedClass, selectedSection]);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const response = await api.getStudents({ class_id: selectedClass, section_id: selectedSection });
      const studentList = response.items || [];
      setStudents(studentList);
      setRecords(studentList.map((s) => ({ student_id: s.id, status: 'present' as AttendanceStatus, remarks: '' })));
    } catch (error) {
      console.error('Failed to fetch students:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords((prev) => prev.map((r) => r.student_id === studentId ? { ...r, status } : r));
  };

  const markAllPresent = () => {
    setRecords((prev) => prev.map((r) => ({ ...r, status: 'present' })));
  };

  const handleSubmit = async () => {
    if (!selectedClass || !selectedSection || !selectedSubject) {
      showToast('error', 'Error', 'Please select class, section and subject');
      return;
    }
    setIsSaving(true);
    try {
      const data: AttendanceCreate = {
        class_id: selectedClass,
        section_id: selectedSection,
        subject_id: selectedSubject,
        date,
        records: records.map((r) => ({ student_id: r.student_id, status: r.status, remarks: r.remarks || null, arrival_time: null })),
        is_draft: false,
      };
      await api.submitAttendance(data);
      showToast('success', 'Success', 'Attendance submitted successfully');
    } catch (error) {
      showToast('error', 'Error', 'Failed to submit attendance');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClass);
  const presentCount = records.filter((r) => r.status === 'present').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;
  const lateCount = records.filter((r) => r.status === 'late').length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Take Attendance</h1><p className="page-subtitle">Mark daily attendance</p></div>
      </div>
      <div className="card mb-6">
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group">
              <label className="form-label">Date</label>
              <input type="date" className="form-input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="form-label">Class</label>
              <select className="form-select" value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setSelectedSection(''); }}>
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="form-label">Section</label>
              <select className="form-select" value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)} disabled={!selectedClass}>
                <option value="">Select Section</option>
                {selectedClassObj?.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="form-label">Subject</label>
              <select className="form-select" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                <option value="">Select Subject</option>
                <option value="sub_001">Mathematics</option>
                <option value="sub_002">Science</option>
                <option value="sub_003">English</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="loading-container"><LoadingSpinner /></div>
      ) : students.length > 0 ? (
        <>
          <div className="card mb-4">
            <div className="card-body">
              <div className="flex justify-between items-center">
                <div className="flex gap-6">
                  <div className="text-center"><span className="text-2xl font-bold text-success">{presentCount}</span><div className="text-sm text-muted">Present</div></div>
                  <div className="text-center"><span className="text-2xl font-bold text-danger">{absentCount}</span><div className="text-sm text-muted">Absent</div></div>
                  <div className="text-center"><span className="text-2xl font-bold text-warning">{lateCount}</span><div className="text-sm text-muted">Late</div></div>
                </div>
                <button className="btn btn-secondary" onClick={markAllPresent}><RefreshCw size={16} />Mark All Present</button>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-body" style={{ padding: 0 }}>
              <div className="attendance-list">
                {students.map((student) => {
                  const record = records.find((r) => r.student_id === student.id);
                  return (
                    <div key={student.id} className="attendance-item">
                      <div className="flex items-center gap-3">
                        <Avatar name={student.name} size="sm" />
                        <div><div className="font-medium">{student.name}</div><div className="text-sm text-muted">Roll: {student.roll_number || '-'}</div></div>
                      </div>
                      <div className="attendance-buttons">
                        <button className={`status-btn present ${record?.status === 'present' ? 'active' : ''}`} onClick={() => updateStatus(student.id, 'present')}><CheckCircle size={20} />P</button>
                        <button className={`status-btn absent ${record?.status === 'absent' ? 'active' : ''}`} onClick={() => updateStatus(student.id, 'absent')}><XCircle size={20} />A</button>
                        <button className={`status-btn late ${record?.status === 'late' ? 'active' : ''}`} onClick={() => updateStatus(student.id, 'late')}><Clock size={20} />L</button>
                        <button className={`status-btn half-day ${record?.status === 'half_day' ? 'active' : ''}`} onClick={() => updateStatus(student.id, 'half_day')}>H</button>
                        <button className={`status-btn leave ${record?.status === 'leave' ? 'active' : ''}`} onClick={() => updateStatus(student.id, 'leave')}>Lv</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="form-actions"><button className="btn btn-primary" onClick={handleSubmit} disabled={isSaving}><Save size={16} />{isSaving ? 'Submitting...' : 'Submit Attendance'}</button></div>
        </>
      ) : selectedClass && selectedSection ? (
        <div className="card"><div className="card-body"><div className="empty-state"><p>No students found</p></div></div></div>
      ) : (
        <div className="card"><div className="card-body"><div className="empty-state"><p>Select class and section to take attendance</p></div></div></div>
      )}
    </div>
  );
}
