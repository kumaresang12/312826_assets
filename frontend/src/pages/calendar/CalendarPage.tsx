import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { calendarApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { CalendarResponse, Holiday, Event, ApiError } from '../../types';

export function CalendarPage() {
  const [data, setData] = useState<CalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchCalendar = async () => {
      try {
        const response = await calendarApi.get();
        setData(response);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load calendar', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchCalendar();
  }, [showError]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    // Add days from previous month
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push({ date: d, isCurrentMonth: false });
    }

    // Add days of current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }

    // Add days from next month
    const endPadding = 42 - days.length; // 6 rows * 7 days
    for (let i = 1; i <= endPadding; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
  };

  const formatDate = (date: Date) => date.toISOString().split('T')[0];
  
  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const getEventsForDate = (date: Date) => {
    if (!data) return { holidays: [] as Holiday[], events: [] as Event[] };
    const dateStr = formatDate(date);
    
    const holidays = data.holidays.filter((h: Holiday) => {
      return dateStr >= h.start_date && dateStr <= h.end_date;
    });
    
    const events = data.events.filter((e: Event) => {
      return dateStr >= e.start_date && dateStr <= e.end_date;
    });

    return { holidays, events };
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthYear = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Calendar"
        description={data?.academic_year ? `Academic Year: ${data.academic_year.name}` : ''}
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Calendar' }]}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={prevMonth}>
              <ChevronLeft size={20} />
            </Button>
            <span style={{ fontWeight: 600, minWidth: 180, textAlign: 'center' }}>{monthYear}</span>
            <Button variant="ghost" size="sm" onClick={nextMonth}>
              <ChevronRight size={20} />
            </Button>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <div style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: 'var(--color-danger-100)' }} />
              <span style={{ fontSize: 'var(--font-size-sm)' }}>Holiday</span>
            </div>
            <div className="flex items-center gap-2">
              <div style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: 'var(--color-primary-100)' }} />
              <span style={{ fontSize: 'var(--font-size-sm)' }}>Event</span>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="calendar-grid">
            {weekDays.map(day => (
              <div key={day} className="calendar-header">{day}</div>
            ))}
            {days.map(({ date, isCurrentMonth }, index) => {
              const { holidays, events } = getEventsForDate(date);
              return (
                <div
                  key={index}
                  className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday(date) ? 'today' : ''}`}
                >
                  <div className="calendar-day-number">{date.getDate()}</div>
                  {holidays.map((h: Holiday, i: number) => (
                    <div key={`h-${i}`} className="calendar-event holiday" title={h.name}>
                      {h.name}
                    </div>
                  ))}
                  {events.map((e: Event, i: number) => (
                    <div key={`e-${i}`} className="calendar-event event" title={e.name}>
                      {e.name}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
