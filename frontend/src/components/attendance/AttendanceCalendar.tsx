import React, { useMemo } from 'react';
import type { Attendance } from '../../types';

interface AttendanceCalendarProps {
  records: Attendance[];
  month: number; // 0-11
  year: number;
  onDateClick?: (date: string) => void;
}

export function AttendanceCalendar({
  records,
  month,
  year,
  onDateClick,
}: AttendanceCalendarProps) {
  const calendarData = useMemo(() => {
    // Build a map of date -> status
    const statusMap: Record<string, string> = {};
    records.forEach((record) => {
      statusMap[record.date] = record.status;
    });

    // Get first day of month and total days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();

    // Build weeks
    const weeks: { date: number | null; dateStr: string | null; status: string | null }[][] = [];
    let currentWeek: { date: number | null; dateStr: string | null; status: string | null }[] = [];

    // Fill in empty days at start
    for (let i = 0; i < startDayOfWeek; i++) {
      currentWeek.push({ date: null, dateStr: null, status: null });
    }

    // Fill in days
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      currentWeek.push({
        date: day,
        dateStr,
        status: statusMap[dateStr] || null,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }

    // Fill in remaining days
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push({ date: null, dateStr: null, status: null });
      }
      weeks.push(currentWeek);
    }

    return weeks;
  }, [records, month, year]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const getStatusClass = (status: string | null) => {
    if (!status) return '';
    switch (status) {
      case 'P': return 'calendar-day--present';
      case 'A': return 'calendar-day--absent';
      case 'L': return 'calendar-day--late';
      case 'HD': return 'calendar-day--half-day';
      case 'E': return 'calendar-day--excused';
      default: return '';
    }
  };

  return (
    <div className="attendance-calendar">
      <div className="attendance-calendar__header">
        <h3 className="attendance-calendar__title">
          {monthNames[month]} {year}
        </h3>
      </div>
      <div className="attendance-calendar__grid">
        <div className="attendance-calendar__weekdays">
          {dayNames.map((day) => (
            <div key={day} className="calendar-weekday">{day}</div>
          ))}
        </div>
        <div className="attendance-calendar__days">
          {calendarData.map((week, weekIndex) => (
            <div key={weekIndex} className="calendar-week">
              {week.map((day, dayIndex) => (
                <div
                  key={dayIndex}
                  className={`calendar-day ${day.date ? 'calendar-day--has-date' : ''} ${getStatusClass(day.status)}`}
                  onClick={() => day.dateStr && onDateClick?.(day.dateStr)}
                >
                  {day.date && (
                    <>
                      <span className="calendar-day__number">{day.date}</span>
                      {day.status && (
                        <span className="calendar-day__status">{day.status}</span>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="attendance-calendar__legend">
        <div className="legend-item">
          <span className="legend-dot legend-dot--present"></span>
          <span>Present</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot legend-dot--absent"></span>
          <span>Absent</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot legend-dot--late"></span>
          <span>Late</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot legend-dot--half-day"></span>
          <span>Half Day</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot legend-dot--excused"></span>
          <span>Excused</span>
        </div>
      </div>
    </div>
  );
}
