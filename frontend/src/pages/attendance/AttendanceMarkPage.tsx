import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Send, CheckCircle, XCircle, Clock, MinusCircle } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Loading } from '../../components/ui/Spinner';
import { attendanceApi, classesApi, studentsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Class, Section, Student, AttendanceStatus, AttendanceRecord, ApiError } from '../../types';

interface AttendanceEntry {
  student_id: string;
  student_name: string;
  roll_number: string;
  status: AttendanceStatus;
  arrival_time?: string;
  remarks?: string;
}

export function AttendanceMarkPage() {
  const { classId, sectionId } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();

  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedClass, setSelectedClass] = useState(classId || '');
  const [selectedSection, setSelectedSection] = useState(sectionId || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await classesApi.list();
        setClasses(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      }
    };
    fetchClasses();
  }, [showError]);

  useEffect(() => {
    if (selectedClass) {
      const cls = classes.find(c => c.id === selectedClass);
      setSections(cls?.sections || []);
    } else {
      setSections([]);
      setSelectedSection('');
    }
  }, [selectedClass, classes]);

  useEffect(() => {
    const fetchStudentsAndAttendance = async () => {
      if (!selectedClass || !selectedSection || !date) return;
      
      setLoading(true);
      try {
        // Fetch students
        const studentsData = await studentsApi.list({
          class_id: selectedClass,
          section_id: selectedSection,
        });

        // Try to fetch existing attendance
        const existingRecords: Record<string, AttendanceRecord> = {};
        try {
          const attendanceData = await attendanceApi.getByClassSectionDate(
            selectedClass,
            selectedSection,
            date
          );
          attendanceData.records.forEach((r: AttendanceRecord) => {
            existingRecords[r.student_id] = r;
          });
        } catch {
          // No existing attendance
        }

        // Map students to entries
        const newEntries: AttendanceEntry[] = studentsData.items.map((student: Student) => ({
          student_id: student.id,
          student_name: `${student.first_name} ${student.last_name}`,
          roll_number: student.roll_number,
          status: existingRecords[student.id]?.status || 'present',
          arrival_time: existingRecords[student.id]?.arrival_time || undefined,
          remarks: existingRecords[student.id]?.remarks || undefined,
        }));

        setEntries(newEntries);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load students', error.detail);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentsAndAttendance();
  }, [selectedClass, selectedSection, date, showError]);

  const updateEntry = (studentId: string, field: keyof AttendanceEntry, value: string) => {
    setEntries(entries.map(e => 
      e.student_id === studentId ? { ...e, [field]: value } : e
    ));
  };

  const markAll = (status: AttendanceStatus) => {
    setEntries(entries.map(e => ({ ...e, status })));
  };

  const saveDraft = async () => {
    if (!selectedClass || !selectedSection || !date) return;
    
    setSaving(true);
    try {
      await attendanceApi.saveDraft({
        class_id: selectedClass,
        section_id: selectedSection,
        date,
        records: entries.map(e => ({
          student_id: e.student_id,
          status: e.status,
          arrival_time: e.arrival_time,
          remarks: e.remarks,
        })),
      });
      showSuccess('Draft saved successfully');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save draft', error.detail);
    } finally {
      setSaving(false);
    }
  };

  const submitAttendance = async () => {
    if (!selectedClass || !selectedSection || !date) return;
    
    setSubmitting(true);
    try {
      await attendanceApi.bulkMark({
        class_id: selectedClass,
        section_id: selectedSection,
        date,
        records: entries.map(e => ({
          student_id: e.student_id,
          status: e.status,
          arrival_time: e.arrival_time,
          remarks: e.remarks,
        })),
      });
      showSuccess('Attendance submitted successfully');
      navigate('/attendance');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to submit attendance', error.detail);
    } finally {
      setSubmitting(false);
    }
  };

  const classOptions = [
    { value: '', label: 'Select Class' },
    ...classes.map(c => ({ value: c.id, label: c.name }))
  ];

  const sectionOptions = [
    { value: '', label: 'Select Section' },
    ...sections.map((s: Section) => ({ value: s.id, label: s.name }))
  ];

  const statusOptions: AttendanceStatus[] = ['present', 'absent', 'late', 'half_day', 'leave'];

  const getStatusIcon = (status: AttendanceStatus) => {
    switch (status) {
      case 'present': return <CheckCircle size={20} style={{ color: 'var(--color-present)' }} />;
      case 'absent': return <XCircle size={20} style={{ color: 'var(--color-absent)' }} />;
      case 'late': return <Clock size={20} style={{ color: 'var(--color-late)' }} />;
      case 'half_day': return <MinusCircle size={20} style={{ color: 'var(--color-half-day)' }} />;
      case 'leave': return <MinusCircle size={20} style={{ color: 'var(--color-leave)' }} />;
      default: return null;
    }
  };

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedClass(e.target.value);
  };

  const handleSectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedSection(e.target.value);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDate(e.target.value);
  };

  const summary = {
    present: entries.filter((e: AttendanceEntry) => e.status === 'present').length,
    absent: entries.filter((e: AttendanceEntry) => e.status === 'absent').length,
    late: entries.filter((e: AttendanceEntry) => e.status === 'late').length,
    leave: entries.filter((e: AttendanceEntry) => e.status === 'leave' || e.status === 'half_day').length,
  };

  return (
    <div>
      <PageHeader
        title="Mark Attendance"
        description="Record daily attendance for students"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Attendance', path: '/attendance' },
          { label: 'Mark' },
        ]}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4 flex-wrap">
            <Select
              options={classOptions}
              value={selectedClass}
              onChange={handleClassChange}
              style={{ minWidth: 150 }}
            />
            <Select
              options={sectionOptions}
              value={selectedSection}
              onChange={handleSectionChange}
              disabled={!selectedClass}
              style={{ minWidth: 150 }}
            />
            <Input
              type="date"
              value={date}
              onChange={handleDateChange}
              style={{ width: 'auto' }}
            />
          </div>
        </CardHeader>

        <CardBody>
          {loading ? (
            <Loading />
          ) : entries.length === 0 ? (
            <div className="text-center text-muted" style={{ padding: 'var(--space-12)' }}>
              Select a class and section to mark attendance
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-4">
                  <span>Total: {entries.length}</span>
                  <span style={{ color: 'var(--color-present)' }}>Present: {summary.present}</span>
                  <span style={{ color: 'var(--color-absent)' }}>Absent: {summary.absent}</span>
                  <span style={{ color: 'var(--color-late)' }}>Late: {summary.late}</span>
                  <span style={{ color: 'var(--color-leave)' }}>Leave: {summary.leave}</span>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => markAll('present')}>
                    Mark All Present
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => markAll('absent')}>
                    Mark All Absent
                  </Button>
                </div>
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Arrival Time</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(entry => (
                      <tr key={entry.student_id}>
                        <td>{entry.roll_number}</td>
                        <td>{entry.student_name}</td>
                        <td>
                          <div className="flex gap-1">
                            {statusOptions.map(status => (
                              <button
                                key={status}
                                type="button"
                                className={`status-btn ${entry.status === status ? 'active' : ''}`}
                                onClick={() => updateEntry(entry.student_id, 'status', status)}
                                title={status}
                              >
                                {getStatusIcon(status)}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td>
                          <Input
                            type="time"
                            value={entry.arrival_time || ''}
                            onChange={(e) => updateEntry(entry.student_id, 'arrival_time', e.target.value)}
                            style={{ width: 120 }}
                          />
                        </td>
                        <td>
                          <Input
                            value={entry.remarks || ''}
                            onChange={(e) => updateEntry(entry.student_id, 'remarks', e.target.value)}
                            placeholder="Add remarks..."
                            style={{ minWidth: 150 }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardBody>

        {entries.length > 0 && (
          <CardFooter className="flex justify-end gap-4">
            <Button variant="secondary" onClick={saveDraft} loading={saving}>
              <Save size={16} />
              Save Draft
            </Button>
            <Button onClick={submitAttendance} loading={submitting}>
              <Send size={16} />
              Submit Attendance
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
