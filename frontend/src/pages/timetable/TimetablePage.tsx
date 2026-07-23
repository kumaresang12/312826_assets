import React, { useState, useEffect } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { getTimetable, getClasses } from '../../api-client';
import { Timetable, ClassOut, TimetableSlot } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'
];

export function TimetablePage() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      const cls = classes.find((c) => c.id === selectedClass);
      setSections(cls?.sections || []);
      setSelectedSection('');
    }
  }, [selectedClass, classes]);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      loadTimetable();
    }
  }, [selectedClass, selectedSection]);

  async function loadClasses() {
    setIsLoading(true);
    try {
      const data = await getClasses();
      setClasses(data);
      if (data.length > 0) {
        setSelectedClass(data[0].id);
      }
    } catch (error) {
      showNotification('Failed to load classes', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  async function loadTimetable() {
    setIsLoading(true);
    try {
      const data = await getTimetable({ class_id: selectedClass, section: selectedSection });
      setTimetable(data.length > 0 ? data[0] : null);
    } catch (error) {
      showNotification('Failed to load timetable', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const getSlotForDayTime = (day: string, time: string): TimetableSlot | undefined => {
    return timetable?.slots.find(
      (slot) => slot.day === day && slot.start_time === time
    );
  };

  const todayDay = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];

  if (isLoading && classes.length === 0) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Timetable</h1>
          <p className="page-subtitle">View class schedule</p>
        </div>
        <div className="flex gap-2">
          <button
            className={`btn btn-sm ${viewMode === 'week' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('week')}
          >
            <Calendar size={16} />
            Week
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'day' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('day')}
          >
            <Clock size={16} />
            Today
          </button>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body">
          <div className="filters-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                <option value="">Select Class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                <option value="">Select Section</option>
                {sections.map((section) => (
                  <option key={section} value={section}>
                    {section}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'week' ? (
        <div className="card">
          <div className="card-body" style={{ overflowX: 'auto' }}>
            <table className="timetable-grid">
              <thead>
                <tr>
                  <th style={{ width: 100 }}>Time</th>
                  {DAYS.map((day) => (
                    <th
                      key={day}
                      className={day === todayDay ? 'today' : ''}
                      style={{ textTransform: 'capitalize' }}
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time) => (
                  <tr key={time}>
                    <td className="time-cell">{time}</td>
                    {DAYS.map((day) => {
                      const slot = getSlotForDayTime(day, time);
                      return (
                        <td
                          key={`${day}-${time}`}
                          className={`slot-cell ${slot ? 'has-slot' : ''} ${
                            day === todayDay ? 'today' : ''
                          }`}
                        >
                          {slot && (
                            <div className="timetable-slot">
                              <div className="slot-subject">{slot.subject_id}</div>
                              <div className="slot-teacher">{slot.teacher_id}</div>
                              <div className="slot-time">
                                {slot.start_time} - {slot.end_time}
                              </div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {(!timetable || timetable.slots.length === 0) && (
              <div className="empty-state">
                <p>No timetable configured for this class</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ textTransform: 'capitalize' }}>
              Today ({todayDay})
            </h3>
          </div>
          <div className="card-body">
            {timetable?.slots
              .filter((slot) => slot.day === todayDay)
              .sort((a, b) => a.start_time.localeCompare(b.start_time))
              .map((slot, index) => (
                <div key={index} className="today-slot">
                  <div className="today-slot-time">
                    {slot.start_time} - {slot.end_time}
                  </div>
                  <div className="today-slot-details">
                    <div className="today-slot-subject">{slot.subject_id}</div>
                    <div className="today-slot-teacher">{slot.teacher_id}</div>
                  </div>
                </div>
              ))}

            {(!timetable ||
              timetable.slots.filter((slot) => slot.day === todayDay).length === 0) && (
              <div className="empty-state">
                <p>No classes scheduled for today</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
