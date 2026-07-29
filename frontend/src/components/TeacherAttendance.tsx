import { useState, useEffect } from "react";
import { CheckCircle, AlertCircle, Users } from "lucide-react";
import type { Class, AttendanceResponse, AttendanceStatus } from "../types";
import {
  getMyClasses,
  getClassAttendance,
  submitAttendance,
} from "../api-client";

export default function TeacherAttendance() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [students, setStudents] = useState<AttendanceResponse[]>([]);
  const [attendance, setAttendance] = useState<
    Record<string, AttendanceStatus | null>
  >({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Fetch classes on mount
  useEffect(() => {
    async function fetchClasses() {
      try {
        const response = await getMyClasses();
        if (response.success) {
          setClasses(response.data);
          if (response.data.length > 0) {
            setSelectedClassId(response.data[0].id);
          }
        }
      } catch (err) {
        console.error("Error fetching classes:", err);
      }
    }
    fetchClasses();
  }, []);

  // Fetch attendance when class or date changes
  useEffect(() => {
    if (!selectedClassId) return;

    async function fetchAttendance() {
      setLoading(true);
      setMessage(null);
      try {
        const response = await getClassAttendance(selectedClassId, selectedDate);
        setStudents(response.records);
        setIsEditMode(response.is_edit_mode);

        // Initialize attendance state
        const attendanceMap: Record<string, AttendanceStatus | null> = {};
        response.records.forEach((r) => {
          attendanceMap[r.student_id] = r.status;
        });
        setAttendance(attendanceMap);
      } catch (err) {
        console.error("Error fetching attendance:", err);
        setMessage({ type: "error", text: "Failed to load attendance data" });
      } finally {
        setLoading(false);
      }
    }
    fetchAttendance();
  }, [selectedClassId, selectedDate]);

  function handleStatusChange(studentId: string, status: AttendanceStatus) {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  }

  function handleMarkAllPresent() {
    const newAttendance: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      newAttendance[s.student_id] = "present";
    });
    setAttendance(newAttendance);
  }

  async function handleSubmit() {
    // Check if all students have status
    const allMarked = students.every((s) => attendance[s.student_id]);
    if (!allMarked) {
      setMessage({
        type: "error",
        text: "Please mark attendance for all students",
      });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const records = students.map((s) => ({
        student_id: s.student_id,
        status: attendance[s.student_id] as AttendanceStatus,
      }));

      const response = await submitAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      if (response.success) {
        setMessage({ type: "success", text: "Attendance saved successfully!" });
        setIsEditMode(true);
      } else {
        setMessage({ type: "error", text: response.message });
      }
    } catch (err) {
      console.error("Error submitting attendance:", err);
      setMessage({ type: "error", text: "Failed to save attendance" });
    } finally {
      setSubmitting(false);
    }
  }

  const today = new Date().toISOString().split("T")[0];
  const canEdit = selectedDate === today;
  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const markedCount = Object.values(attendance).filter(Boolean).length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">
          Record daily attendance for your classes
        </p>
      </div>

      {/* Class and Date Selection */}
      <div className="card mb-6">
        <div className="form-row">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Select Class</label>
            <select
              className="form-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.grade}
                  {cls.section ? ` - ${cls.section}` : ""})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Select Date</label>
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={today}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === "success" ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          {message.text}
        </div>
      )}

      {/* Edit Mode Warning */}
      {isEditMode && canEdit && (
        <div className="alert alert-info">
          <AlertCircle size={20} />
          Attendance has already been recorded for this class today. You can
          edit it until midnight.
        </div>
      )}

      {!canEdit && selectedDate !== today && (
        <div className="alert alert-warning">
          <AlertCircle size={20} />
          Attendance can only be modified on the day it was recorded.
        </div>
      )}

      {/* Student List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            {selectedClass?.name} - {selectedDate}
          </h2>
          <div className="flex gap-3">
            <button
              className="btn btn-secondary"
              onClick={handleMarkAllPresent}
              disabled={loading || !canEdit}
            >
              Mark All Present
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading || submitting || !canEdit || markedCount === 0}
            >
              {submitting ? (
                <span className="spinner" />
              ) : isEditMode ? (
                "Update Attendance"
              ) : (
                "Submit Attendance"
              )}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ margin: "0 auto" }} />
            <p>Loading students...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <Users className="empty-state-icon" size={48} />
            <h3 className="empty-state-title">No students enrolled</h3>
            <p>No students are enrolled in this class yet.</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: "100px" }}>Student ID</th>
                    <th>Student Name</th>
                    <th>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.student_id}>
                      <td>{student.student_school_id}</td>
                      <td>{student.student_name}</td>
                      <td>
                        <div className="attendance-options">
                          {(
                            ["present", "absent", "late", "excused"] as const
                          ).map((status) => (
                            <div key={status} className="attendance-option">
                              <input
                                type="radio"
                                id={`${student.student_id}-${status}`}
                                name={`attendance-${student.student_id}`}
                                value={status}
                                checked={
                                  attendance[student.student_id] === status
                                }
                                onChange={() =>
                                  handleStatusChange(student.student_id, status)
                                }
                                disabled={!canEdit}
                              />
                              <label
                                htmlFor={`${student.student_id}-${status}`}
                              >
                                {status}
                              </label>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span className="pagination-info">
                {markedCount} of {students.length} students marked
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
