import { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Loading } from '../../components/ui/Spinner';
import { timetableApi, classesApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Class, TimetableEntry, ApiError } from '../../types';

const DAYS = [
  { value: 'mon', label: 'Monday' },
  { value: 'tue', label: 'Tuesday' },
  { value: 'wed', label: 'Wednesday' },
  { value: 'thu', label: 'Thursday' },
  { value: 'fri', label: 'Friday' },
];

export function TimetablePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await classesApi.list();
        setClasses(response.items);
        if (response.items.length > 0 && response.items[0].sections.length > 0) {
          setSelectedClass(response.items[0].id);
          setSelectedSection(response.items[0].sections[0].id);
        }
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load classes', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchClasses();
  }, [showError]);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      const fetchTimetable = async () => {
        setLoading(true);
        try {
          const response = await timetableApi.getByClassSection(selectedClass, selectedSection);
          setEntries(response.entries);
        } catch (err) {
          const error = err as ApiError;
          showError('Failed to load timetable', error.detail);
          setEntries([]);
        } finally {
          setLoading(false);
        }
      };
      fetchTimetable();
    }
  }, [selectedClass, selectedSection, showError]);

  const currentClass = classes.find(c => c.id === selectedClass);
  const sections = currentClass?.sections || [];

  const getEntriesForDay = (day: string) => {
    return entries
      .filter(e => e.day_of_week === day)
      .sort((a, b) => a.period_number - b.period_number);
  };

  const periods = [...new Set(entries.map(e => e.period_number))].sort((a, b) => a - b);

  return (
    <div>
      <PageHeader
        title="Timetable"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Timetable' },
        ]}
      />

      <Card className="mb-4">
        <CardBody>
          <div className="flex gap-4">
            <Select
              label="Class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                const cls = classes.find(c => c.id === e.target.value);
                if (cls && cls.sections.length > 0) {
                  setSelectedSection(cls.sections[0].id);
                } else {
                  setSelectedSection('');
                }
              }}
              options={classes.map(c => ({ value: c.id, label: c.name }))}
              style={{ minWidth: 200 }}
            />
            <Select
              label="Section"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              options={sections.map(s => ({ value: s.id, label: s.name }))}
              style={{ minWidth: 150 }}
            />
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <Loading />
      ) : entries.length === 0 ? (
        <Card>
          <CardBody>
            <div className="empty-state">
              <p>No timetable entries found for this class/section</p>
            </div>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody style={{ overflowX: 'auto' }}>
            <table className="timetable-table">
              <thead>
                <tr>
                  <th>Period</th>
                  {DAYS.map(day => (
                    <th key={day.value}>{day.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map(period => {
                  const firstEntry = entries.find(e => e.period_number === period);
                  return (
                    <tr key={period}>
                      <td className="period-cell">
                        <div className="period-number">Period {period}</div>
                        {firstEntry && (
                          <div className="period-time">
                            {firstEntry.start_time} - {firstEntry.end_time}
                          </div>
                        )}
                      </td>
                      {DAYS.map(day => {
                        const entry = getEntriesForDay(day.value).find(e => e.period_number === period);
                        if (!entry) {
                          return <td key={day.value} className="timetable-cell empty">-</td>;
                        }
                        if (entry.is_break) {
                          return (
                            <td key={day.value} className="timetable-cell break">
                              <div className="break-label">Break</div>
                            </td>
                          );
                        }
                        return (
                          <td key={day.value} className="timetable-cell">
                            <div className="subject-name">{entry.subject_name || 'Free'}</div>
                            {entry.teacher_name && (
                              <div className="teacher-name">{entry.teacher_name}</div>
                            )}
                            {entry.room && (
                              <div className="room-name">{entry.room}</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
