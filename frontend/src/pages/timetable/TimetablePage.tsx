import { useState, useEffect } from 'react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Select from '../../components/common/Select';
import { Card, CardHeader } from '../../components/common/Card';
import type { Class, Timetable } from '../../types';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

export default function TimetablePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [loading, setLoading] = useState(false);

  const sections = classes.find(c => c.id === selectedClass)?.sections || [];

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await apiClient.getClasses();
        setClasses(data);
        if (data.length > 0) {
          setSelectedClass(data[0].id);
          if (data[0].sections.length > 0) {
            setSelectedSection(data[0].sections[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      const fetchTimetable = async () => {
        setLoading(true);
        try {
          const data = await apiClient.getTimetable(selectedClass, selectedSection);
          setTimetable(data);
        } catch (err) {
          setTimetable(null);
        } finally {
          setLoading(false);
        }
      };
      fetchTimetable();
    }
  }, [selectedClass, selectedSection]);

  const getSlotForTime = (day: string, time: string) => {
    if (!timetable) return null;
    return timetable.slots.find(
      slot => slot.day === day && slot.start_time === time
    );
  };

  return (
    <>
      <PageHeader
        title="Timetable"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Timetable' },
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
              const cls = classes.find(c => c.id === e.target.value);
              if (cls && cls.sections.length > 0) {
                setSelectedSection(cls.sections[0]);
              }
            }}
          />
          <Select
            label="Section"
            options={sections.map(s => ({ value: s, label: s }))}
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            disabled={!selectedClass}
          />
        </div>
      </Card>

      {loading ? (
        <div className="loading-overlay" style={{ minHeight: 300 }}>
          <div className="spinner"></div>
          <span>Loading timetable...</span>
        </div>
      ) : (
        <Card>
          <CardHeader title="Weekly Schedule" />
          <div className="timetable-grid">
            <div className="timetable-header">
              <div className="timetable-cell timetable-time-header">Time</div>
              {DAYS.map(day => (
                <div key={day} className="timetable-cell timetable-day-header">
                  {day.charAt(0).toUpperCase() + day.slice(1)}
                </div>
              ))}
            </div>
            {HOURS.map(time => (
              <div key={time} className="timetable-row">
                <div className="timetable-cell timetable-time">{time}</div>
                {DAYS.map(day => {
                  const slot = getSlotForTime(day, time);
                  return (
                    <div key={`${day}-${time}`} className={`timetable-cell timetable-slot ${slot ? 'has-class' : ''}`}>
                      {slot ? (
                        <>
                          <div className="timetable-subject">{slot.subject_name || 'Subject'}</div>
                          <div className="timetable-teacher">{slot.teacher_name || 'Teacher'}</div>
                        </>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
