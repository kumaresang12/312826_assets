import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Calendar,
  Clock,
  Save,
} from "lucide-react";
import {
  getClasses,
  getClassStudents,
  getClassAttendance,
  bulkAttendance,
} from "../api-client";
import type {
  Class,
  StudentSummary,
  AttendanceWithDetails,
  AttendanceStatus,
  AttendanceRecordInput,
} from "../types";

interface AttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

function AttendancePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [existingRecords, setExistingRecords] = useState<AttendanceWithDetails[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceRecord>>(
    new Map()
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    async function fetchClasses() {
      try {
        const data = await getClasses({ is_active: true });
        setClasses(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load classes");
      }
    }
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId && selectedDate) {
      loadAttendanceData();
    }
  }, [selectedClassId, selectedDate]);

  const loadAttendanceData = async () => {
    if (!selectedClassId) return;

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      // Get students and existing attendance in parallel
      const [studentsData, attendanceData] = await Promise.all([
        getClassStudents(selectedClassId),
        getClassAttendance(selectedClassId, { date: selectedDate }),
      ]);

      setStudents(studentsData);
      setExistingRecords(attendanceData);

      // Initialize attendance records
      const records = new Map<string, AttendanceRecord>();
      studentsData.forEach((student) => {
        const existing = attendanceData.find((a) => a.student_id === student.id);
        records.set(student.id, {
          student_id: student.id,
          status: existing?.status || "PRESENT",
          arrival_time: existing?.arrival_time || undefined,
          notes: existing?.notes || undefined,
        });
      });
      setAttendanceRecords(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attendance data");
    } finally {
      setLoading(false);
    }
  };

  const updateRecord = (studentId: string, updates: Partial<AttendanceRecord>) => {
    setAttendanceRecords((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(studentId);
      if (current) {
        newMap.set(studentId, { ...current, ...updates });
      }
      return newMap;
    });
  };

  const handleSave = async () => {
    if (!selectedClassId || attendanceRecords.size === 0) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const records: AttendanceRecordInput[] = Array.from(attendanceRecords.values()).map(
        (record) => ({
          student_id: record.student_id,
          status: record.status,
          arrival_time: record.status === "LATE" ? record.arrival_time : undefined,
          notes: record.notes,
        })
      );

      const result = await bulkAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      if (result.success) {
        setSuccess(
          `Attendance saved successfully! ${result.present} present, ${result.absent} absent, ${result.late} late, ${result.excused} excused. Attendance rate: ${result.attendance_rate.toFixed(1)}%`
        );
        // Refresh data
        loadAttendanceData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const getStatusButtonClass = (
    studentStatus: AttendanceStatus,
    buttonStatus: AttendanceStatus
  ) => {
    const isSelected = studentStatus === buttonStatus;
    return `status-btn ${isSelected ? `selected ${buttonStatus.toLowerCase()}` : ""}`;
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const hasExistingRecords = existingRecords.length > 0;

  return (
    <div>
      {error && (
        <div className="alert error">
          <AlertTriangle className="alert-icon" />
          <div className="alert-content">
            <div className="alert-message">{error}</div>
          </div>
        </div>
      )}

      {success && (
        <div className="alert success">
          <Check className="alert-icon" />
          <div className="alert-content">
            <div className="alert-message">{success}</div>
          </div>
        </div>
      )}

      {/* Selection Controls */}
      <div className="card" style={{ marginBottom: "var(--spacing-6)" }}>
        <div className="card-body">
          <div style={{ display: "flex", gap: "var(--spacing-4)", flexWrap: "wrap", alignItems: "flex-end" }}>
            <div className="form-group" style={{ marginBottom: 0, minWidth: "250px", flex: 1 }}>
              <label className="form-label">Select Class</label>
              <select
                className="form-input form-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">Choose a class...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.class_code} - {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0, minWidth: "180px" }}>
              <label className="form-label">Date</label>
              <div style={{ position: "relative" }}>
                <Calendar
                  size={16}
                  style={{
                    position: "absolute",
                    left: "var(--spacing-3)",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--color-text-muted)",
                  }}
                />
                <input
                  type="date"
                  className="form-input"
                  style={{ paddingLeft: "var(--spacing-10)" }}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>
            </div>

            {selectedClassId && (
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving || students.length === 0}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Attendance"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Info Banner */}
      {selectedClass && hasExistingRecords && (
        <div className="alert info" style={{ marginBottom: "var(--spacing-6)" }}>
          <Clock className="alert-icon" />
          <div className="alert-content">
            <div className="alert-message">
              Attendance has already been marked for this class on {selectedDate}. You can edit the existing records below.
            </div>
          </div>
        </div>
      )}

      {/* Attendance Grid */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : selectedClassId && students.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              {selectedClass?.name} - {students.length} Students
            </h3>
            <div style={{ display: "flex", gap: "var(--spacing-4)" }}>
              <span className="badge status-present">
                Present: {Array.from(attendanceRecords.values()).filter((r) => r.status === "PRESENT").length}
              </span>
              <span className="badge status-absent">
                Absent: {Array.from(attendanceRecords.values()).filter((r) => r.status === "ABSENT").length}
              </span>
              <span className="badge status-late">
                Late: {Array.from(attendanceRecords.values()).filter((r) => r.status === "LATE").length}
              </span>
              <span className="badge status-excused">
                Excused: {Array.from(attendanceRecords.values()).filter((r) => r.status === "EXCUSED").length}
              </span>
            </div>
          </div>
          <div className="card-body" style={{ padding: "var(--spacing-4)" }}>
            <div className="attendance-grid">
              {students.map((student) => {
                const record = attendanceRecords.get(student.id);
                if (!record) return null;

                return (
                  <div key={student.id} className="attendance-row">
                    <div className="attendance-student">
                      <div className="student-avatar">
                        {getInitials(student.first_name, student.last_name)}
                      </div>
                      <div className="student-info">
                        <div className="student-name">
                          {student.first_name} {student.last_name}
                        </div>
                        <div className="student-id">{student.student_id}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "var(--spacing-4)", alignItems: "center", flexWrap: "wrap" }}>
                      <div className="attendance-status-buttons">
                        {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as AttendanceStatus[]).map(
                          (status) => (
                            <button
                              key={status}
                              type="button"
                              className={getStatusButtonClass(record.status, status)}
                              onClick={() => updateRecord(student.id, { status })}
                            >
                              {status}
                            </button>
                          )
                        )}
                      </div>

                      {record.status === "LATE" && (
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                          <Clock size={14} style={{ color: "var(--color-text-muted)" }} />
                          <input
                            type="time"
                            className="form-input"
                            style={{ width: "120px", padding: "var(--spacing-1) var(--spacing-2)", fontSize: "var(--font-size-xs)" }}
                            value={record.arrival_time || ""}
                            onChange={(e) =>
                              updateRecord(student.id, { arrival_time: e.target.value })
                            }
                            placeholder="Arrival time"
                          />
                        </div>
                      )}

                      <input
                        type="text"
                        className="form-input"
                        style={{ width: "200px", padding: "var(--spacing-1) var(--spacing-2)", fontSize: "var(--font-size-xs)" }}
                        value={record.notes || ""}
                        onChange={(e) =>
                          updateRecord(student.id, { notes: e.target.value })
                        }
                        placeholder="Add note..."
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card-footer">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--color-text-secondary)", fontSize: "var(--font-size-sm)" }}>
                {students.length} students in this class
              </span>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Attendance"}
              </button>
            </div>
          </div>
        </div>
      ) : selectedClassId ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <AlertTriangle className="empty-state-icon" />
              <h3 className="empty-state-title">No Students Enrolled</h3>
              <p className="empty-state-description">
                This class has no students enrolled. Please enroll students from the Classes page before marking attendance.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <Calendar className="empty-state-icon" />
              <h3 className="empty-state-title">Select a Class</h3>
              <p className="empty-state-description">
                Choose a class and date above to start marking attendance.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AttendancePage;
