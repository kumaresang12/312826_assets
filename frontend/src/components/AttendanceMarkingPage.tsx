import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck,
  Users,
  Check,
  X,
  Search,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import type {
  CurrentUser,
  SectionWithCourse,
  StudentWithDepartment,
  AttendanceRecord,
  AttendanceStatus,
} from '../types';
import * as api from '../api-client';

interface AttendanceMarkingPageProps {
  currentUser: CurrentUser | null;
}

interface StudentAttendanceState {
  student: StudentWithDepartment;
  status: AttendanceStatus | null;
  existingRecord: AttendanceRecord | null;
}

export default function AttendanceMarkingPage({ currentUser }: AttendanceMarkingPageProps) {
  const [sections, setSections] = useState<SectionWithCourse[]>([]);
  const [selectedSection, setSelectedSection] = useState<SectionWithCourse | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [students, setStudents] = useState<StudentAttendanceState[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Load sections for the current user
  useEffect(() => {
    async function loadSections() {
      if (!currentUser) return;
      try {
        const response = await api.getSections({
          user_id: currentUser.role === 'faculty' ? currentUser.user_id : undefined,
        });
        setSections(response.sections);
      } catch (err) {
        console.error('Failed to load sections:', err);
      }
    }
    loadSections();
  }, [currentUser]);

  // Load students and existing attendance when section/date changes
  const loadStudentsAndAttendance = useCallback(async () => {
    if (!selectedSection) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Load students
      const studentsResponse = await api.getStudentsBySection(
        selectedSection.course_id,
        selectedSection.section_id
      );

      // Load existing attendance
      let existingRecords: AttendanceRecord[] = [];
      try {
        existingRecords = await api.getAttendance(selectedSection.section_id, selectedDate);
      } catch {
        // No existing attendance, that's fine
      }

      // Build the student attendance state
      const recordMap = new Map(existingRecords.map((r) => [r.student_id, r]));
      const studentsWithStatus: StudentAttendanceState[] = studentsResponse.students.map(
        (student) => ({
          student,
          status: recordMap.get(student.student_id)?.status ?? null,
          existingRecord: recordMap.get(student.student_id) ?? null,
        })
      );

      setStudents(studentsWithStatus);
      setIsEditMode(existingRecords.length > 0);
    } catch (err) {
      setError('Failed to load students. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedSection, selectedDate]);

  useEffect(() => {
    if (selectedSection && selectedDate) {
      loadStudentsAndAttendance();
    }
  }, [selectedSection, selectedDate, loadStudentsAndAttendance]);

  // Get max date (today - can't mark future)
  const getMaxDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Handle individual status change
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student.student_id === studentId
          ? { ...s, status: s.status === status ? null : status }
          : s
      )
    );
    setSuccess(null);
  };

  // Bulk mark all present
  const handleMarkAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' })));
    setSuccess(null);
  };

  // Bulk mark all absent
  const handleMarkAllAbsent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'absent' })));
    setSuccess(null);
  };

  // Clear all marks
  const handleClearAll = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: null })));
    setSuccess(null);
  };

  // Submit attendance
  const handleSubmit = async () => {
    if (!selectedSection) return;

    const unmarked = students.filter((s) => s.status === null);
    if (unmarked.length > 0) {
      setError(`Please mark attendance for all students. ${unmarked.length} student(s) unmarked.`);
      setShowConfirmModal(false);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await api.submitAttendance({
        course_id: selectedSection.course_id,
        section_id: selectedSection.section_id,
        date: selectedDate,
        records: students.map((s) => ({
          student_id: s.student.student_id,
          status: s.status!,
        })),
      });

      setSuccess(
        `Attendance submitted successfully! Present: ${response.summary.present}, Absent: ${response.summary.absent}, Total: ${response.summary.total} (${response.summary.percentage}%)`
      );
      setShowConfirmModal(false);
      setIsEditMode(true);

      // Reload to get the new records
      await loadStudentsAndAttendance();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to submit attendance';
      setError(message);
    } finally {
      setSubmitting(false);
      setShowConfirmModal(false);
    }
  };

  // Filter students by search
  const filteredStudents = students.filter(
    (s) =>
      s.student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.student.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.student.roll_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Summary stats
  const presentCount = students.filter((s) => s.status === 'present').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const unmarkedCount = students.filter((s) => s.status === null).length;
  const totalCount = students.length;

  return (
    <div className="page-content">
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div className="card-header">
          <h2 className="card-title">
            <ClipboardCheck size={20} style={{ marginRight: 'var(--spacing-2)' }} />
            Mark Attendance
          </h2>
        </div>
        <div className="card-body">
          {/* Selection Controls */}
          <div className="form-row" style={{ marginBottom: 'var(--spacing-4)' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select Course / Section</label>
              <select
                className="form-control"
                value={selectedSection?.section_id || ''}
                onChange={(e) => {
                  const section = sections.find((s) => s.section_id === e.target.value);
                  setSelectedSection(section || null);
                  setStudents([]);
                  setError(null);
                  setSuccess(null);
                }}
              >
                <option value="">-- Select Course / Section --</option>
                {sections.map((section) => (
                  <option key={section.section_id} value={section.section_id}>
                    {section.course_code} - {section.course_name} (Section {section.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select Date</label>
              <input
                type="date"
                className="form-control"
                value={selectedDate}
                max={getMaxDate()}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setError(null);
                  setSuccess(null);
                }}
              />
            </div>
          </div>

          {isEditMode && (
            <div className="alert alert-warning" style={{ marginBottom: 'var(--spacing-4)' }}>
              <AlertCircle size={16} className="alert-icon" />
              <span>
                Attendance has already been submitted for this date. You are now in edit mode.
              </span>
            </div>
          )}

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 'var(--spacing-4)' }}>
              <AlertCircle size={16} className="alert-icon" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success" style={{ marginBottom: 'var(--spacing-4)' }}>
              <CheckCircle size={16} className="alert-icon" />
              <span>{success}</span>
            </div>
          )}
        </div>
      </div>

      {/* Student List */}
      {selectedSection && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Users size={20} style={{ marginRight: 'var(--spacing-2)' }} />
              Students ({totalCount})
            </h3>
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <button className="btn btn-success btn-sm" onClick={handleMarkAllPresent}>
                <Check size={14} /> Mark All Present
              </button>
              <button className="btn btn-danger btn-sm" onClick={handleMarkAllAbsent}>
                <X size={14} /> Mark All Absent
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleClearAll}>
                Clear All
              </button>
            </div>
          </div>

          <div className="card-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
            {/* Summary */}
            <div className="attendance-summary">
              <div className="summary-item">
                <div className="value">{totalCount}</div>
                <div className="label">Total Students</div>
              </div>
              <div className="summary-item present">
                <div className="value">{presentCount}</div>
                <div className="label">Present</div>
              </div>
              <div className="summary-item absent">
                <div className="value">{absentCount}</div>
                <div className="label">Absent</div>
              </div>
              <div className="summary-item">
                <div className="value">{unmarkedCount}</div>
                <div className="label">Unmarked</div>
              </div>
            </div>

            {/* Search */}
            <div style={{ marginBottom: 'var(--spacing-4)' }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 'var(--spacing-3)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-gray-400)',
                  }}
                />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by name or roll number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ paddingLeft: 'var(--spacing-8)' }}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="empty-state">
              <Users size={64} className="empty-state-icon" />
              <h3 className="empty-state-title">No Students Found</h3>
              <p className="empty-state-text">
                {students.length === 0
                  ? 'No students are enrolled in this section.'
                  : 'No students match your search criteria.'}
              </p>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>#</th>
                      <th>Roll Number</th>
                      <th>Name</th>
                      <th>Department</th>
                      <th className="text-center" style={{ width: '200px' }}>
                        Attendance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((item, index) => (
                      <tr key={item.student.student_id}>
                        <td>{index + 1}</td>
                        <td>
                          <strong>{item.student.roll_number}</strong>
                        </td>
                        <td>
                          {item.student.first_name} {item.student.last_name}
                        </td>
                        <td>{item.student.department_name}</td>
                        <td className="text-center">
                          <div className="attendance-toggle">
                            <button
                              className={`attendance-btn ${item.status === 'present' ? 'present' : ''}`}
                              onClick={() => handleStatusChange(item.student.student_id, 'present')}
                            >
                              <Check size={12} /> Present
                            </button>
                            <button
                              className={`attendance-btn ${item.status === 'absent' ? 'absent' : ''}`}
                              onClick={() => handleStatusChange(item.student.student_id, 'absent')}
                            >
                              <X size={12} /> Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  padding: 'var(--spacing-4)',
                  borderTop: '1px solid var(--color-gray-200)',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 'var(--spacing-3)',
                }}
              >
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => setShowConfirmModal(true)}
                  disabled={unmarkedCount > 0 || submitting}
                >
                  {isEditMode ? 'Update Attendance' : 'Submit Attendance'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Confirm Submission</h3>
              <button className="modal-close" onClick={() => setShowConfirmModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 'var(--spacing-4)' }}>
                Are you sure you want to submit attendance for{' '}
                <strong>
                  {selectedSection?.course_code} - Section {selectedSection?.name}
                </strong>{' '}
                on <strong>{new Date(selectedDate).toLocaleDateString()}</strong>?
              </p>
              <div className="attendance-summary">
                <div className="summary-item">
                  <div className="value">{totalCount}</div>
                  <div className="label">Total</div>
                </div>
                <div className="summary-item present">
                  <div className="value">{presentCount}</div>
                  <div className="label">Present</div>
                </div>
                <div className="summary-item absent">
                  <div className="value">{absentCount}</div>
                  <div className="label">Absent</div>
                </div>
                <div className="summary-item">
                  <div className="value">
                    {totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0}%
                  </div>
                  <div className="label">Attendance</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
