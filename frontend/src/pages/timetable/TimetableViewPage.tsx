import { useState, useEffect } from 'react';
import { api } from '../../api-client';
import type { TimetableEntry, Class } from '../../types';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
};

export default function TimetableViewPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    fetchClasses();
    if (isTeacher && user?.teacher_id) {
      fetchTeacherTimetable(user.teacher_id);
    }
  }, [user]);

  useEffect(() => {
    if (selectedClass && selectedSection) fetchClassTimetable();
  }, [selectedClass, selectedSection]);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    } finally {
      if (!isTeacher) setIsLoading(false);
    }
  };

  const fetchClassTimetable = async () => {
    setIsLoading(true);
    try {
      const response = await api.getClassTimetable(selectedClass);
      setTimetable(
        response.filter((t) => t.section_id === selectedSection) || []
      );
    } catch (error) {
      console.error('Failed to fetch timetable:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTeacherTimetable = async (teacherId: string) => {
    setIsLoading(true);
    try {
      const response = await api.getTeacherTimetable(teacherId);
      setTimetable(response || []);
    } catch (error) {
      console.error('Failed to fetch timetable:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClass);
  const periods = Array.from({ length: 8 }, (_, i) => i + 1);

  const getEntry = (day: string, period: number) => {
    return timetable.find(
      (t) => t.day_of_week === day && t.period_number === period
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Timetable</h1>
          <p className="page-subtitle">
            {isTeacher ? 'Your teaching schedule' : 'Class timetable'}
          </p>
        </div>
      </div>
      {!isTeacher && (
        <div className="card mb-6">
          <div className="card-body">
            <div className="filters-row">
              <div className="filter-group">
                <label className="form-label">Class</label>
                <select
                  className="form-select"
                  value={selectedClass}
                  onChange={(e) => {
                    setSelectedClass(e.target.value);
                    setSelectedSection('');
                  }}
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label className="form-label">Section</label>
                <select
                  className="form-select"
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  disabled={!selectedClass}
                >
                  <option value="">Select Section</option>
                  {selectedClassObj?.sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="loading-container">
              <LoadingSpinner />
            </div>
          ) : timetable.length > 0 || isTeacher ? (
            <div className="timetable-grid">
              <div className="timetable-header">
                <div className="timetable-corner">Period</div>
                {DAYS.map((day) => (
                  <div key={day} className="timetable-day-header">
                    {DAY_LABELS[day]}
                  </div>
                ))}
              </div>
              <div className="timetable-body">
                {periods.map((period) => (
                  <div key={period} className="timetable-row">
                    <div className="timetable-period">{period}</div>
                    {DAYS.map((day) => {
                      const entry = getEntry(day, period);
                      return (
                        <div
                          key={day}
                          className={`timetable-cell ${entry ? 'has-entry' : ''}`}
                        >
                          {entry ? (
                            <div className="timetable-entry">
                              <div className="timetable-subject">
                                {entry.subject_name}
                              </div>
                              <div className="timetable-teacher">
                                {entry.teacher_name}
                              </div>
                              {entry.start_time && (
                                <div className="timetable-time">
                                  {entry.start_time} - {entry.end_time}
                                </div>
                              )}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>
                {isTeacher
                  ? 'No scheduled classes'
                  : 'Select class and section to view timetable'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
