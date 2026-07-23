import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Clock, CheckCircle, Users } from 'lucide-react';
import { StatusBadge, AttendanceStatusBadge } from '../../components/Badge';
import { getClasses, getSubjects, getStudents, submitAttendance, saveDraft } from '../../api-client';
import { ClassOut, Subject, Student, AttendanceStatus, AttendanceEntry } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; color: string }[] = [
  { value: 'present', label: 'P', color: 'var(--color-success-500)' },
  { value: 'absent', label: 'A', color: 'var(--color-error-500)' },
  { value: 'late', label: 'L', color: 'var(--color-warning-500)' },
  { value: 'half_day', label: 'H', color: 'var(--color-warning-600)' },
  { value: 'leave', label: 'Lv', color: 'var(--color-primary-500)' },
];

export function TakeAttendancePage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [entries, setEntries] = useState<Record<string, AttendanceEntry>>({});
  const [sections, setSections] = useState<string[]>([]);

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      const cls = classes.find((c) => c.id === selectedClass);
      setSections(cls?.sections || []);
      setSelectedSection('');
    }
  }, [selectedClass, classes]);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      loadStudents();
    }
  }, [selectedClass, selectedSection]);

  async function loadOptions() {
    setIsLoading(true);
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      showNotification('Failed to load data', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  async function loadStudents() {
    try {
      const data = await getStudents({
        class_id: selectedClass,
        section: selectedSection,
      });
      setStudents(data.filter((s) => s.section === selectedSection));
      
      // Initialize entries
      const initialEntries: Record<string, AttendanceEntry> = {};
      data.filter((s) => s.section === selectedSection).forEach((student) => {
        initialEntries[student.id] = {
          student_id: student.id,
          status: 'present',
          remarks: null,
        };
      });
      setEntries(initialEntries);
    } catch (error) {
      showNotification('Failed to load students', 'error');
    }
  }

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setEntries((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setEntries((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks: remarks || null,
      },
    }));
  };

  const markAllAs = (status: AttendanceStatus) => {
    setEntries((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((studentId) => {
        updated[studentId] = { ...updated[studentId], status };
      });
      return updated;
    });
  };

  const handleSaveDraft = async () => {
    if (!selectedClass || !selectedSection || !selectedSubject) {
      showNotification('Please select class, section, and subject', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveDraft({
        class_id: selectedClass,
        section: selectedSection,
        subject_id: selectedSubject,
        date: selectedDate,
        entries: Object.values(entries),
        is_draft: true,
      });
      showNotification('Draft saved successfully', 'success');
    } catch (error) {
      showNotification('Failed to save draft', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedClass || !selectedSection || !selectedSubject) {
      showNotification('Please select class, section, and subject', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitAttendance({
        class_id: selectedClass,
        section: selectedSection,
        subject_id: selectedSubject,
        date: selectedDate,
        entries: Object.values(entries),
        is_draft: false,
      });
      showNotification('Attendance submitted successfully', 'success');
      navigate('/attendance/history');
    } catch (error) {
      showNotification(
        error instanceof Error ? error.message : 'Failed to submit attendance',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const presentCount = Object.values(entries).filter((e) => e.status === 'present').length;
  const absentCount = Object.values(entries).filter((e) => e.status === 'absent').length;
  const lateCount = Object.values(entries).filter((e) => e.status === 'late').length;

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Take Attendance</h1>
          <p className="page-subtitle">Mark attendance for your class</p>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body">
          <div className="attendance-filters">
            <div className="form-group">
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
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
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                <option value="">Select Section</option>
                {sections.map((section) => (
                  <option key={section} value={section}>
                    {section}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Subject</label>
              <select
                className="form-select"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                <option value="">Select Subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </div>
      </div>

      {students.length > 0 && (
        <>
          <div className="card mb-6">
            <div className="card-body">
              <div className="attendance-summary">
                <div className="attendance-stat">
                  <Users size={20} />
                  <span>Total: {students.length}</span>
                </div>
                <div className="attendance-stat present">
                  <CheckCircle size={20} />
                  <span>Present: {presentCount}</span>
                </div>
                <div className="attendance-stat absent">
                  <span>Absent: {absentCount}</span>
                </div>
                <div className="attendance-stat late">
                  <Clock size={20} />
                  <span>Late: {lateCount}</span>
                </div>
              </div>

              <div className="quick-actions mt-4">
                <span style={{ marginRight: 'var(--space-3)', color: 'var(--color-text-secondary)' }}>
                  Quick Actions:
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={() => markAllAs('present')}
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-error"
                  onClick={() => markAllAs('absent')}
                >
                  Mark All Absent
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body" style={{ padding: 0 }}>
              <table className="table attendance-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>#</th>
                    <th>Student</th>
                    <th style={{ width: 300 }}>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student.id}>
                      <td>{index + 1}</td>
                      <td>
                        <div className="student-info">
                          <div className="student-name">{student.name}</div>
                          <div className="student-id">{student.admission_number}</div>
                        </div>
                      </td>
                      <td>
                        <div className="status-buttons">
                          {STATUS_OPTIONS.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              className={`status-btn ${
                                entries[student.id]?.status === option.value ? 'active' : ''
                              }`}
                              style={{
                                '--status-color': option.color,
                              } as React.CSSProperties}
                              onClick={() => handleStatusChange(student.id, option.value)}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Optional remarks"
                          value={entries[student.id]?.remarks || ''}
                          onChange={(e) => handleRemarksChange(student.id, e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
            >
              Save as Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              <Save size={16} />
              {isSubmitting ? 'Submitting...' : 'Submit Attendance'}
            </button>
          </div>
        </>
      )}

      {selectedClass && selectedSection && students.length === 0 && (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <p>No students found in this class and section</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
