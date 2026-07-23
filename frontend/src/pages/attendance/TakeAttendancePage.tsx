import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, Clock, Save, Send } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import { Card, CardHeader } from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import type { Class, Subject, Student, AttendanceEntry, AttendanceStatus } from '../../types';

export default function TakeAttendancePage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [entries, setEntries] = useState<Map<string, AttendanceEntry>>(new Map());
  const [loading, setLoading] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sections = classes.find(c => c.id === selectedClass)?.sections || [];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesData, subjectsData] = await Promise.all([
          apiClient.getClasses(),
          apiClient.getSubjects(),
        ]);
        setClasses(classesData);
        setSubjects(subjectsData);
      } catch (err) {
        setError('Failed to load data');
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      const fetchStudents = async () => {
        setLoadingStudents(true);
        try {
          const response = await apiClient.getStudents({
            class_id: selectedClass,
            section: selectedSection,
            page_size: 100,
          });
          setStudents(response.items);
          // Initialize entries
          const newEntries = new Map<string, AttendanceEntry>();
          response.items.forEach(student => {
            newEntries.set(student.id, {
              student_id: student.id,
              status: 'present' as AttendanceStatus,
              remarks: undefined,
            });
          });
          setEntries(newEntries);
        } catch (err) {
          setError('Failed to load students');
        } finally {
          setLoadingStudents(false);
        }
      };
      fetchStudents();
    } else {
      setStudents([]);
      setEntries(new Map());
    }
  }, [selectedClass, selectedSection]);

  const updateEntry = (studentId: string, status: AttendanceStatus) => {
    setEntries(prev => {
      const newEntries = new Map(prev);
      const existing = newEntries.get(studentId);
      if (existing) {
        newEntries.set(studentId, { ...existing, status });
      }
      return newEntries;
    });
  };

  const handleSubmit = async (isDraft: boolean) => {
    if (!selectedClass || !selectedSection || !selectedSubject) {
      setError('Please select class, section, and subject');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await apiClient.submitAttendance({
        class_id: selectedClass,
        section: selectedSection,
        subject_id: selectedSubject,
        date: selectedDate,
        entries: Array.from(entries.values()),
        is_draft: isDraft,
      });
      setSuccess(isDraft ? 'Draft saved successfully' : 'Attendance submitted successfully');
      if (!isDraft) {
        setTimeout(() => navigate('/attendance/history'), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attendance');
    } finally {
      setLoading(false);
    }
  };

  const presentCount = Array.from(entries.values()).filter(e => e.status === 'present').length;
  const absentCount = Array.from(entries.values()).filter(e => e.status === 'absent').length;
  const lateCount = Array.from(entries.values()).filter(e => e.status === 'late').length;

  return (
    <>
      <PageHeader
        title="Take Attendance"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Attendance', path: '/attendance' },
          { label: 'Take' },
        ]}
      />

      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <div className="form-row" style={{ margin: 0 }}>
          <Select
            label="Class"
            options={classes.map(c => ({ value: c.id, label: c.name }))}
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setSelectedSection('');
            }}
            placeholder="Select class"
          />
          <Select
            label="Section"
            options={sections.map(s => ({ value: s, label: s }))}
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            placeholder="Select section"
            disabled={!selectedClass}
          />
          <Select
            label="Subject"
            options={subjects.map(s => ({ value: s.id, label: s.name }))}
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            placeholder="Select subject"
          />
          <div>
            <label className="input-label">Date</label>
            <input
              type="date"
              className="input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {error && <Alert variant="error" style={{ marginBottom: 'var(--space-4)' }}>{error}</Alert>}
      {success && <Alert variant="success" style={{ marginBottom: 'var(--space-4)' }}>{success}</Alert>}

      {loadingStudents ? (
        <div className="loading-overlay" style={{ minHeight: 200 }}>
          <div className="spinner"></div>
          <span>Loading students...</span>
        </div>
      ) : students.length > 0 ? (
        <>
          <Card>
            <CardHeader
              title={`Students (${students.length})`}
              subtitle={`Present: ${presentCount} | Absent: ${absentCount} | Late: ${lateCount}`}
            />
            <div className="attendance-list">
              {students.map(student => {
                const entry = entries.get(student.id);
                return (
                  <div key={student.id} className="attendance-item">
                    <div className="attendance-student">
                      <div className="attendance-avatar">
                        {student.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <div className="attendance-name">{student.name}</div>
                        <div className="attendance-number">{student.admission_number}</div>
                      </div>
                    </div>
                    <div className="attendance-actions">
                      <button
                        type="button"
                        className={`attendance-btn present ${entry?.status === 'present' ? 'active' : ''}`}
                        onClick={() => updateEntry(student.id, 'present')}
                        title="Present"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        type="button"
                        className={`attendance-btn absent ${entry?.status === 'absent' ? 'active' : ''}`}
                        onClick={() => updateEntry(student.id, 'absent')}
                        title="Absent"
                      >
                        <X size={18} />
                      </button>
                      <button
                        type="button"
                        className={`attendance-btn late ${entry?.status === 'late' ? 'active' : ''}`}
                        onClick={() => updateEntry(student.id, 'late')}
                        title="Late"
                      >
                        <Clock size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="form-actions" style={{ marginTop: 'var(--space-6)' }}>
              <Button variant="secondary" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                icon={<Save size={16} />}
                onClick={() => handleSubmit(true)}
                loading={loading}
              >
                Save Draft
              </Button>
              <Button
                icon={<Send size={16} />}
                onClick={() => handleSubmit(false)}
                loading={loading}
              >
                Submit Attendance
              </Button>
            </div>
          </Card>
        </>
      ) : selectedClass && selectedSection ? (
        <Card>
          <div className="empty-state">
            <h3 className="empty-state-title">No Students Found</h3>
            <p className="empty-state-description">No students are enrolled in this class and section.</p>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="empty-state">
            <h3 className="empty-state-title">Select Class and Section</h3>
            <p className="empty-state-description">Choose a class and section to view students and take attendance.</p>
          </div>
        </Card>
      )}
    </>
  );
}
