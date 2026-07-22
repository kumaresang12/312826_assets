import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Clock, Check, X, AlertCircle } from 'lucide-react';
import { getClasses, getSubjects, getClassStudents, submitAttendance } from '../api-client';
import { Class, Subject, Student, AttendanceStatus, AttendanceCreate, AttendanceEntry } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function TakeAttendancePage() {
  const navigate = useNavigate();
  const { showToast } = useNotification();

  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [attendance, setAttendance] = useState<Record<string, AttendanceEntry>>({});
  const [showStudents, setShowStudents] = useState(false);

  useEffect(() => {
    loadOptions();
  }, []);

  const loadOptions = async () => {
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Failed to load options:', error);
    }
  };

  const selectedClassData = classes.find((c) => c.id === selectedClass);
  const filteredSubjects = subjects.filter((s) => s.assigned_classes.includes(selectedClass));

  const handleLoadStudents = async () => {
    if (!selectedClass || !selectedSection || !selectedSubject) {
      showToast('warning', 'Please select all fields', 'Class, section, subject, and date are required');
      return;
    }

    setIsLoading(true);
    try {
      const studentsData = await getClassStudents(selectedClass, selectedSection);
      setStudents(studentsData);

      // Initialize attendance with all present
      const initialAttendance: Record<string, AttendanceEntry> = {};
      studentsData.forEach((student) => {
        initialAttendance[student.id] = {
          student_id: student.id,
          status: 'present' as AttendanceStatus,
          remarks: null,
        };
      });
      setAttendance(initialAttendance);
      setShowStudents(true);
    } catch (error) {
      showToast('error', 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks: remarks || null },
    }));
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    setAttendance((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        updated[id] = { ...updated[id], status };
      });
      return updated;
    });
  };

  const handleSubmit = async (isDraft: boolean = false) => {
    setIsSaving(true);
    try {
      const data: AttendanceCreate = {
        class_id: selectedClass,
        section: selectedSection,
        subject_id: selectedSubject,
        date: selectedDate,
        entries: Object.values(attendance),
        is_draft: isDraft,
      };

      await submitAttendance(data);
      showToast(
        'success',
        isDraft ? 'Draft saved' : 'Attendance submitted',
        `Attendance for ${selectedDate} has been ${isDraft ? 'saved as draft' : 'submitted successfully'}`
      );

      if (!isDraft) {
        navigate('/attendance');
      }
    } catch (error) {
      showToast('error', 'Failed to submit attendance', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusCounts = () => {
    const entries = Object.values(attendance);
    return {
      present: entries.filter((e) => e.status === 'present').length,
      absent: entries.filter((e) => e.status === 'absent').length,
      late: entries.filter((e) => e.status === 'late').length,
      leave: entries.filter((e) => e.status === 'leave').length,
    };
  };

  const counts = getStatusCounts();

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Take Attendance</h1>
        <p className="page-subtitle">Mark attendance for your class</p>
      </div>

      {/* Selection */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <h3 className="card-title">Select Class & Subject</h3>
        </div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedSection('');
                  setSelectedSubject('');
                  setShowStudents(false);
                }}
              >
                <option value="">Select Class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Section *</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setShowStudents(false);
                }}
                disabled={!selectedClass}
              >
                <option value="">Select Section</option>
                {selectedClassData?.sections.map((section) => (
                  <option key={section} value={section}>
                    Section {section}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select
                className="form-select"
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setShowStudents(false);
                }}
                disabled={!selectedClass}
              >
                <option value="">Select Subject</option>
                {filteredSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-input"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setShowStudents(false);
                }}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleLoadStudents}
            disabled={isLoading || !selectedClass || !selectedSection || !selectedSubject}
          >
            {isLoading ? (
              <>
                <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                Loading...
              </>
            ) : (
              'Load Students'
            )}
          </button>
        </div>
      </div>

      {/* Attendance Form */}
      {showStudents && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Mark Attendance ({students.length} students)</h3>
            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
              <span className="badge badge-success">Present: {counts.present}</span>
              <span className="badge badge-danger">Absent: {counts.absent}</span>
              <span className="badge badge-warning">Late: {counts.late}</span>
              <span className="badge badge-info">Leave: {counts.leave}</span>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {/* Quick Actions */}
            <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
              <span style={{ marginRight: 'var(--space-3)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>Mark all as:</span>
              <button className="btn btn-ghost btn-sm" onClick={() => handleMarkAll('present')}>
                <Check size={14} /> Present
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => handleMarkAll('absent')}>
                <X size={14} /> Absent
              </button>
            </div>

            {/* Student List */}
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '50px' }}>#</th>
                    <th>Student</th>
                    <th>Admission No.</th>
                    <th style={{ width: '300px' }}>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student.id}>
                      <td>{index + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div className="avatar avatar-sm">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 'var(--font-weight-medium)' }}>{student.name}</span>
                        </div>
                      </td>
                      <td>{student.admission_number}</td>
                      <td>
                        <div className="status-buttons">
                          <button
                            className={`status-btn status-present ${attendance[student.id]?.status === 'present' ? 'active' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'present')}
                          >
                            <Check size={16} /> P
                          </button>
                          <button
                            className={`status-btn status-absent ${attendance[student.id]?.status === 'absent' ? 'active' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'absent')}
                          >
                            <X size={16} /> A
                          </button>
                          <button
                            className={`status-btn status-late ${attendance[student.id]?.status === 'late' ? 'active' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'late')}
                          >
                            <Clock size={16} /> L
                          </button>
                          <button
                            className={`status-btn status-leave ${attendance[student.id]?.status === 'leave' ? 'active' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'leave')}
                          >
                            <AlertCircle size={16} /> Le
                          </button>
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          style={{ fontSize: 'var(--font-size-sm)' }}
                          placeholder="Add remarks..."
                          value={attendance[student.id]?.remarks || ''}
                          onChange={(e) => handleRemarksChange(student.id, e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Actions */}
          <div style={{ padding: 'var(--space-4)', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
            <button
              className="btn btn-secondary"
              onClick={() => handleSubmit(true)}
              disabled={isSaving}
            >
              Save as Draft
            </button>
            <button
              className="btn btn-primary"
              onClick={() => handleSubmit(false)}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Submit Attendance
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
