import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import type { LeaveRequest, Holiday } from '../types';
import { getLeaveRequests, getHolidays } from '../api-client';

export function TeamCalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    loadCalendarData();
  }, [year]);

  const loadCalendarData = async () => {
    setIsLoading(true);
    try {
      const [requestsData, holidaysData] = await Promise.all([
        getLeaveRequests({ status: 'approved', year }),
        getHolidays(year),
      ]);

      setLeaveRequests(requestsData);
      setHolidays(holidaysData);
    } catch (error) {
      console.error('Failed to load calendar data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isWeekend = (date: Date) => {
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  const isHoliday = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return holidays.some((h) => h.date === dateStr);
  };

  const getHolidayName = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const holiday = holidays.find((h) => h.date === dateStr);
    return holiday?.name || '';
  };

  const getLeaveEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return leaveRequests.filter((request) => {
      const startDate = new Date(request.start_date);
      const endDate = new Date(request.end_date);
      const checkDate = new Date(dateStr);
      return checkDate >= startDate && checkDate <= endDate;
    });
  };

  const getEventClass = (leaveTypeName: string) => {
    const name = leaveTypeName.toLowerCase();
    if (name.includes('annual')) return 'annual';
    if (name.includes('sick')) return 'sick';
    if (name.includes('casual')) return 'casual';
    return 'annual';
  };

  const navigateMonth = (delta: number) => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + delta);
      return newDate;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInPrevMonth = getDaysInMonth(year, month - 1);

  // Build calendar grid
  const calendarDays: { date: Date; currentMonth: boolean }[] = [];

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    const date = new Date(year, month - 1, daysInPrevMonth - i);
    calendarDays.push({ date, currentMonth: false });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(year, month, i);
    calendarDays.push({ date, currentMonth: true });
  }

  // Next month days to fill the grid
  const remainingDays = 42 - calendarDays.length;
  for (let i = 1; i <= remainingDays; i++) {
    const date = new Date(year, month + 1, i);
    calendarDays.push({ date, currentMonth: false });
  }

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="card calendar">
        <div className="calendar-header">
          <div className="calendar-nav">
            <button className="btn btn-icon btn-secondary" onClick={() => navigateMonth(-1)}>
              <ChevronLeft size={20} />
            </button>
            <h2 className="calendar-title">
              {monthNames[month]} {year}
            </h2>
            <button className="btn btn-icon btn-secondary" onClick={() => navigateMonth(1)}>
              <ChevronRight size={20} />
            </button>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={goToToday}>
            <CalendarIcon size={16} />
            Today
          </button>
        </div>

        <div className="calendar-grid">
          {/* Day headers */}
          {dayNames.map((day) => (
            <div key={day} className="calendar-day-header">
              {day}
            </div>
          ))}

          {/* Calendar days */}
          {calendarDays.map(({ date, currentMonth }, index) => {
            const events = currentMonth ? getLeaveEventsForDate(date) : [];
            const holidayFlag = currentMonth && isHoliday(date);
            const holidayName = holidayFlag ? getHolidayName(date) : '';

            return (
              <div
                key={index}
                className={`calendar-day ${!currentMonth ? 'other-month' : ''} ${
                  isToday(date) ? 'today' : ''
                } ${isWeekend(date) && currentMonth ? 'weekend' : ''} ${
                  holidayFlag ? 'holiday' : ''
                }`}
              >
                <div className="calendar-date">{date.getDate()}</div>
                
                {holidayFlag && (
                  <div className="calendar-event holiday" title={holidayName}>
                    {holidayName}
                  </div>
                )}

                {events.slice(0, 3).map((event, eventIndex) => (
                  <div
                    key={eventIndex}
                    className={`calendar-event ${getEventClass(event.leave_type_name)}`}
                    title={`${event.user_name} - ${event.leave_type_name}`}
                  >
                    {event.user_name.split(' ')[0]}
                  </div>
                ))}

                {events.length > 3 && (
                  <div
                    className="calendar-event"
                    style={{
                      background: 'var(--color-gray-100)',
                      color: 'var(--color-gray-600)',
                    }}
                  >
                    +{events.length - 3} more
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="card mt-4" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-primary-100)',
              }}
            />
            <span style={{ fontSize: '14px' }}>Annual Leave</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-error-50)',
              }}
            />
            <span style={{ fontSize: '14px' }}>Sick Leave</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-warning-50)',
              }}
            />
            <span style={{ fontSize: '14px' }}>Casual Leave</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '4px',
                backgroundColor: 'var(--color-success-50)',
              }}
            />
            <span style={{ fontSize: '14px' }}>Holiday</span>
          </div>
        </div>
      </div>
    </div>
  );
}
