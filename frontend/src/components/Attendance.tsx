import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Save,
  RefreshCw,
} from "lucide-react";
import {
  getClasses,
  getClassStudents,
  getClassAttendance,
  bulkMarkAttendance,
} from "../api-client";
import type {
  ClassInfo,
  Student,
  AttendanceStatus,
  AttendanceRecordInput,
  AttendanceWithStudent,
} from "../types";

interface AttendanceRecord {
  student_id: string;
  student_name: string;
  student_code: string;
  status: AttendanceStatus;
  arrival_time: string;
  notes: string;
}

export default function Attendance() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [existingRecords, setExistingRecords] = useState<boolean>(false);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId && selectedDate) {
      loadAttendanceData();
    }
  }, [selectedClassId, selectedDate]);

  async function loadClasses() {
    try {
      setLoading(true);
      const data = await getClasses({ is_active: true });
      setClasses(data);
      if (data.length > 0 && !selectedClassId) {
        setSelectedClassId(data[0].id);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load classes");
    } finally {
      setLoading(false);
    }
  }

  async function loadAttendanceData() {
    try {
      setLoadingStudents(true);
      setError(null);

      // Get class students
      const students = await getClassStudents(selectedClassId);

      // Try to get existing attendance for the date
      let existingAttendance: AttendanceWithStudent[] = [];
      try {
        const attendanceReport = await getClassAttendance(selectedClassId, selectedDate);
        existingAttendance = attendanceReport.records;
        setExistingRecords(existingAttendance.length > 0);
      } catch {
        setExistingRecords(false);
      }

      // Create records for all students
      const attendanceRecords: AttendanceRecord[] = students.map((student: Student) => {
        const existing = existingAttendance.find(
          (r) => r.student_id === student.id
        );
        return {
          student_id: student.id,
          student_name: `${student.first_name} ${student.last_name}`,
          student_code: student.student_id,
          status: existing?.status || "PRESENT",
          arrival_time: existing?.arrival_time || "",
          notes: existing?.notes || "",
        };
      });

      setRecords(attendanceRecords);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attendance data");
    } finally {
      setLoadingStudents(false);
    }
  }

  function handleStatusChange(studentId: string, status: AttendanceStatus) {
    setRecords((prev) =>
      prev.map((r) =>
        r.student_id === studentId
          ? { ...r, status, arrival_time: status === "LATE" ? r.arrival_time : "" }
          : r
      )
    );
  }

  function handleArrivalTimeChange(studentId: string, arrivalTime: string) {
    setRecords((prev) =>
      prev.map((r) =>
        r.student_id === studentId ? { ...r, arrival_time: arrivalTime } : r
      )
    );
  }

  function handleNotesChange(studentId: string, notes: string) {
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, notes } : r))
    );
  }

  function setAllStatus(status: AttendanceStatus) {
    setRecords((prev) =>
      prev.map((r) => ({
        ...r,
        status,
        arrival_time: status === "LATE" ? r.arrival_time : "",
      }))
    );
  }

  async function handleSave() {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const attendanceRecords: AttendanceRecordInput[] = records.map((r) => ({
        student_id: r.student_id,
        status: r.status,
        arrival_time: r.status === "LATE" && r.arrival_time ? r.arrival_time : undefined,
        notes: r.notes || undefined,
      }));

      const response = await bulkMarkAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records: attendanceRecords,
      });

      if (response.success) {
        setSuccess(
          `Attendance saved successfully! Present: ${response.present}, Absent: ${response.absent}, Late: ${response.late}, Excused: ${response.excused}`
        );
        setExistingRecords(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  }

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  // Calculate summary
  const summary = {
    total: records.length,
    present: records.filter((r) => r.status === "PRESENT").length,
    absent: records.filter((r) => r.status === "ABSENT").length,
    late: records.filter((r) => r.status === "LATE").length,
    excused: records.filter((r) => r.status === "EXCUSED").length,
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Mark Attendance</h1>
          <p className="page-subtitle">Record student attendance for your classes</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving || records.length === 0}
        >
          <Save />
          {saving ? "Saving..." : "Save Attendance"}
        </button>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle />
            <span>{success}</span>
          </div>
        )}

        {/* Class and Date Selection */}
        <div className="card" style={{ marginBottom: "var(--space-6)" }}>
          <div className="card-body">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr auto",
                gap: "var(--space-4)",
                alignItems: "end",
              }}
            >
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Select Class</label>
                <select
                  className="form-select"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">Choose a class...</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.class_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>
              <button
                className="btn btn-secondary"
                onClick={loadAttendanceData}
                disabled={!selectedClassId}
              >
                <RefreshCw />
                Refresh
              </button>
            </div>

            {existingRecords && (
              <div
                className="alert alert-warning"
                style={{ marginTop: "var(--space-4)", marginBottom: 0 }}
              >
                <AlertTriangle />
                <span>
                  Attendance already marked for this date. Saving will update existing records.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        {records.length > 0 && (
          <div
            className="stats-grid"
            style={{ gridTemplateColumns: "repeat(5, 1fr)", marginBottom: "var(--space-6)" }}
          >
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-label">Total Students</div>
                <div className="stat-value">{summary.total}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon success">
                <CheckCircle />
              </div>
              <div className="stat-content">
                <div className="stat-label">Present</div>
                <div className="stat-value">{summary.present}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-label">Absent</div>
                <div className="stat-value" style={{ color: "var(--color-error-500)" }}>
                  {summary.absent}
                </div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-label">Late</div>
                <div className="stat-value" style={{ color: "var(--color-warning-500)" }}>
                  {summary.late}
                </div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-content">
                <div className="stat-label">Excused</div>
                <div className="stat-value" style={{ color: "var(--color-info-500)" }}>
                  {summary.excused}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Attendance Grid */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              {selectedClass ? selectedClass.name : "Select a class"}
            </h2>
            {records.length > 0 && (
              <div style={{ display: "flex", gap: "var(--space-2)" }}>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setAllStatus("PRESENT")}
                >
                  Mark All Present
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setAllStatus("ABSENT")}
                >
                  Mark All Absent
                </button>
              </div>
            )}
          </div>
          <div className="card-body">
            {loadingStudents ? (
              <div className="loading">
                <div className="loading-spinner" />
              </div>
            ) : !selectedClassId ? (
              <div className="empty-state">
                <CheckCircle />
                <p className="empty-state-title">Select a Class</p>
                <p className="empty-state-text">
                  Choose a class from the dropdown above to mark attendance
                </p>
              </div>
            ) : records.length === 0 ? (
              <div className="empty-state">
                <AlertTriangle />
                <p className="empty-state-title">No Students</p>
                <p className="empty-state-text">
                  This class doesn't have any enrolled students
                </p>
              </div>
            ) : (
              <div className="attendance-grid">
                {records.map((record) => (
                  <div key={record.student_id} className="attendance-row">
                    <div className="attendance-student">
                      <div className="attendance-student-name">{record.student_name}</div>
                      <div className="attendance-student-id">{record.student_code}</div>
                    </div>
                    <div className="attendance-status-buttons">
                      <button
                        type="button"
                        className={`status-btn present ${
                          record.status === "PRESENT" ? "selected" : ""
                        }`}
                        onClick={() => handleStatusChange(record.student_id, "PRESENT")}
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        className={`status-btn absent ${
                          record.status === "ABSENT" ? "selected" : ""
                        }`}
                        onClick={() => handleStatusChange(record.student_id, "ABSENT")}
                      >
                        Absent
                      </button>
                      <button
                        type="button"
                        className={`status-btn late ${
                          record.status === "LATE" ? "selected" : ""
                        }`}
                        onClick={() => handleStatusChange(record.student_id, "LATE")}
                      >
                        Late
                      </button>
                      <button
                        type="button"
                        className={`status-btn excused ${
                          record.status === "EXCUSED" ? "selected" : ""
                        }`}
                        onClick={() => handleStatusChange(record.student_id, "EXCUSED")}
                      >
                        Excused
                      </button>
                    </div>
                    {record.status === "LATE" && (
                      <div style={{ width: "120px" }}>
                        <input
                          type="time"
                          className="form-input"
                          value={record.arrival_time}
                          onChange={(e) =>
                            handleArrivalTimeChange(record.student_id, e.target.value)
                          }
                          placeholder="Arrival time"
                        />
                      </div>
                    )}
                    <div className="attendance-notes">
                      <input
                        type="text"
                        placeholder="Notes..."
                        value={record.notes}
                        onChange={(e) => handleNotesChange(record.student_id, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
