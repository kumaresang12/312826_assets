import { useState, useEffect } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { getTimetables, getClasses, getSubjects, getTeachers } from '../api-client';
import { Timetable, Class, Subject, Teacher } from '../types';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
const TIME_SLOTS = [
  { start: '08:00', end: '08:45' },
  { start: '08:45', end: '09:30' },
  { start: '09:45', end: '10:30' },
  { start: '10:30', end: '11:15' },
  { start: '11:30', end: '12:15' },
  { start: '12:15', end: '13:00' },
  { start: '14:00', end: '14:45' },
  { start: '14:45', end: '15:30' },
];

export default function TimetablePage() {
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [timetablesData, classesData, subjectsData, teachersData] = await Promise.all([
        getTimetables(),
        getClasses(),
        getSubjects(),
        getTeachers({ page_size: 100 }),
      ]);
      setTimetables(timetablesData);
      setClasses(classesData);
      setSubjects(subjectsData);
      setTeachers(teachersData.items);

      // Pre-select first class and section
      if (classesData.length > 0) {
        setSelectedClass(classesData[0].id);
        if (classesData[0].sections.length > 0) {
          setSelectedSection(classesData[0].sections[0]);
        }
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedClassData = classes.find((c) => c.id === selectedClass);

  const filteredTimetable = timetables.find(
    (t) => t.class_id === selectedClass && t.section === selectedSection
  );

  const getSlotForDayTime = (day: string, timeSlot: { start: string; end: string }) => {
    if (!filteredTimetable) return null;
    return filteredTimetable.slots.find(
      (slot) =>
        slot.day === day &&
        slot.start_time === timeSlot.start &&
        slot.end_time === timeSlot.end
    );
  };

  const getSubjectName = (subjectId: string) => {
    return subjects.find((s) => s.id === subjectId)?.name || 'Unknown';
  };

  const getTeacherName = (teacherId: string) => {
    return teachers.find((t) => t.id === teacherId)?.name || 'Unknown';
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Timetable</h1>
        <p className="page-subtitle">Weekly class schedule</p>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  const cls = classes.find((c) => c.id === e.target.value);
                  if (cls && cls.sections.length > 0) {
                    setSelectedSection(cls.sections[0]);
                  }
                }}
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                {selectedClassData?.sections.map((section) => (
                  <option key={section} value={section}>
                    Section {section}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Timetable Grid */}
      <div className="card">
        <div className="card-body" style={{ padding: 0, overflowX: 'auto' }}>
          {!filteredTimetable ? (
            <div className="empty-state">
              <Calendar size={48} style={{ color: 'var(--color-text-muted)' }} />
              <h3 className="empty-state-title">No timetable found</h3>
              <p className="empty-state-description">
                Timetable for this class and section has not been created yet.
              </p>
            </div>
          ) : (
            <table className="timetable-table">
              <thead>
                <tr>
                  <th style={{ width: '100px' }}>Time</th>
                  {DAYS.map((day) => (
                    <th key={day} style={{ textTransform: 'capitalize' }}>
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((timeSlot, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)', backgroundColor: 'var(--color-bg-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <Clock size={14} />
                        <span>{timeSlot.start}</span>
                      </div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                        {timeSlot.end}
                      </div>
                    </td>
                    {DAYS.map((day) => {
                      const slot = getSlotForDayTime(day, timeSlot);
                      return (
                        <td key={day} className={slot ? 'timetable-cell-filled' : ''}>
                          {slot ? (
                            <div>
                              <div style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--color-primary-700)' }}>
                                {getSubjectName(slot.subject_id)}
                              </div>
                              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                                {getTeacherName(slot.teacher_id)}
                              </div>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--color-text-muted)' }}>-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
