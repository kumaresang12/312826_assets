import React from 'react';
import type { AttendanceStatus, Student } from '../../types';
import { StatusToggle } from './StatusToggle';

interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
}

interface AttendanceGridProps {
  students: Student[];
  records: Record<string, AttendanceStatus>;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  disabled?: boolean;
}

export function AttendanceGrid({
  students,
  records,
  onStatusChange,
  disabled = false,
}: AttendanceGridProps) {
  return (
    <div className="attendance-grid">
      <div className="attendance-grid__header">
        <div className="attendance-grid__cell attendance-grid__cell--header attendance-grid__cell--name">
          Student Name
        </div>
        <div className="attendance-grid__cell attendance-grid__cell--header attendance-grid__cell--admission">
          Admission #
        </div>
        <div className="attendance-grid__cell attendance-grid__cell--header attendance-grid__cell--status">
          Status
        </div>
      </div>
      <div className="attendance-grid__body">
        {students.map((student) => (
          <div key={student.id} className="attendance-grid__row">
            <div className="attendance-grid__cell attendance-grid__cell--name">
              {student.first_name} {student.last_name}
            </div>
            <div className="attendance-grid__cell attendance-grid__cell--admission">
              {student.admission_number}
            </div>
            <div className="attendance-grid__cell attendance-grid__cell--status">
              <StatusToggle
                value={records[student.id] || 'P'}
                onChange={(status) => onStatusChange(student.id, status)}
                disabled={disabled}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
