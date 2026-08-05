import { useState, useEffect } from 'react';
import { Save, Check, X, Clock, Shield, AlertCircle, Search } from 'lucide-react';
import type { Class, RosterStudent, AttendanceStatus, AttendanceRecord } from '../types';
import { getClasses, getClassAttendance, saveAttendance } from '../api-client';

export default function AttendancePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await getClasses();
        setClasses(response.data);
        if (response.data.length > 0 && !selectedClassId) {
          setSelectedClassId(response.data[0].id);
        }
      } catch (error) {
        console.error('Failed to load classes:', error);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (!selectedClassId || !selectedDate) return;

    const fetchRoster = async () => {
      setLoading(true);
      try {
        const response = await getClassAttendance(selectedClassId, selectedDate);
        setRoster(response.data.roster);
      } catch (error) {
        console.error('Failed to load roster:', error);
        setRoster([]);
      } finally {
        setLoading(false);
      }
    };
    fetchRoster();
  }, [selectedClassId, selectedDate]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setRoster((prev) =>
      prev.map((student) =>
        student.student_id === studentId ? { ...student, status } : student
      )
    );
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setRoster((prev) =>
      prev.map((student) =>
        student.student_id === studentId ? { ...student, notes } : student
      )
    );
  };

  const handleSave = async () => {
    // Check all students have a status
    const unmarked = roster.filter((s) => !s.status);
    if (unmarked.length > 0) {
      setMessage({
        type: 'error',
        text: `Please mark attendance for all students. ${unmarked.length} student(s) remaining.`,
      });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const records: AttendanceRecord[] = roster.map((s) => ({
        student_id: s.student_id,
        status: s.status!,
        notes: s.notes || undefined,
      }));

      await saveAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      setMessage({ type: 'success', text: 'Attendance saved successfully!' });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save attendance',
      });
    } finally {
      setSaving(false);
    }
  };

  const markAllAs = (status: AttendanceStatus) => {
    setRoster((prev) => prev.map((student) => ({ ...student, status })));
  };

  const filteredRoster = roster.filter((student) =>
    student.name.toLowerCase().includes(search.toLowerCase()) ||
    student.student_code.toLowerCase().includes(search.toLowerCase())
  );

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const markedCount = roster.filter((s) => s.status).length;
  const totalCount = roster.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mark Attendance</h1>
          <p className="text-gray-500">Record daily attendance for your classes</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || roster.length === 0}
          className="btn btn-primary"
        >
          {saving ? (
            <>
              <span className="spinner" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Attendance
            </>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="class" className="label">Select Class</label>
              <select
                id="class"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="select"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} - Grade {cls.grade}{cls.section ? ` (${cls.section})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="date" className="label">Date</label>
              <input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="search" className="label">Search Students</label>
              <div className="search-input-container">
                <Search className="search-icon" />
                <input
                  id="search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or ID..."
                  className="input search-input"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div
          className={`flex items-center gap-2 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          {message.text}
        </div>
      )}

      {/* Roster */}
      <div className="card">
        <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {selectedClass?.name || 'Select a class'}
            </h2>
            <p className="text-sm text-gray-500">
              {markedCount} of {totalCount} students marked
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => markAllAs('present')} className="btn btn-sm btn-secondary">
              Mark All Present
            </button>
            <button onClick={() => markAllAs('absent')} className="btn btn-sm btn-secondary">
              Mark All Absent
            </button>
          </div>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner w-8 h-8" />
            </div>
          ) : filteredRoster.length === 0 ? (
            <div className="empty-state">
              <p>{roster.length === 0 ? 'No students in this class' : 'No students match your search'}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredRoster.map((student) => (
                <StudentRow
                  key={student.student_id}
                  student={student}
                  onStatusChange={handleStatusChange}
                  onNotesChange={handleNotesChange}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StudentRow({
  student,
  onStatusChange,
  onNotesChange,
}: {
  student: RosterStudent;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  onNotesChange: (studentId: string, notes: string) => void;
}) {
  const [showNotes, setShowNotes] = useState(false);

  const statuses: { value: AttendanceStatus; label: string; icon: typeof Check }[] = [
    { value: 'present', label: 'Present', icon: Check },
    { value: 'absent', label: 'Absent', icon: X },
    { value: 'late', label: 'Late', icon: Clock },
    { value: 'excused', label: 'Excused', icon: Shield },
  ];

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="avatar">
            {student.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{student.name}</p>
            <p className="text-sm text-gray-500">{student.student_code}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {statuses.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => onStatusChange(student.student_id, value)}
              className={`status-btn ${student.status === value ? `active-${value}` : ''}`}
            >
              <Icon className="w-4 h-4 inline mr-1" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <button
          onClick={() => setShowNotes(!showNotes)}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          {showNotes ? 'Hide notes' : 'Add notes'}
        </button>
        {showNotes && (
          <input
            type="text"
            value={student.notes || ''}
            onChange={(e) => onNotesChange(student.student_id, e.target.value)}
            placeholder="Add a note..."
            className="input mt-2"
          />
        )}
      </div>
    </div>
  );
}
