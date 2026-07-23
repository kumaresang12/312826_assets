import { useState, useEffect } from 'react';
import { Plus, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { api } from '../../api-client';
import type { Holiday } from '../../types';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge, { type BadgeVariant } from '../../components/common/Badge';

export default function HolidayCalendarPage() {
  const { user } = useAuth();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => { fetchHolidays(); }, []);

  const fetchHolidays = async () => {
    setIsLoading(true);
    try {
      const response = await api.getHolidays();
      setHolidays(response.items || []);
    } catch (error) {
      console.error('Failed to fetch holidays:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    return { daysInMonth, firstDayOfMonth };
  };

  const { daysInMonth, firstDayOfMonth } = getDaysInMonth(currentMonth);

  const isHoliday = (day: number) => {
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return holidays.find((h) => h.start_date <= dateStr && h.end_date >= dateStr);
  };

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

  const getHolidayTypeColor = (type: string): BadgeVariant => {
    switch (type) {
      case 'national': return 'danger';
      case 'regional': return 'warning';
      case 'school': return 'info';
      default: return 'default';
    }
  };

  const monthName = currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' });

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div><h1 className="page-title">Holiday Calendar</h1><p className="page-subtitle">View school holidays</p></div>
        {user?.role === 'admin' && <button className="btn btn-primary"><Plus size={16} />Add Holiday</button>}
      </div>
      <div className="grid grid-cols-3 gap-6">
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <button className="btn btn-ghost btn-sm" onClick={prevMonth}><ChevronLeft size={20} /></button>
            <h3 className="card-title">{monthName}</h3>
            <button className="btn btn-ghost btn-sm" onClick={nextMonth}><ChevronRight size={20} /></button>
          </div>
          <div className="card-body">
            <div className="calendar-grid">
              <div className="calendar-header">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="calendar-header-cell">{d}</div>
                ))}
              </div>
              <div className="calendar-body">
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} className="calendar-cell empty" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const holiday = isHoliday(day);
                  return (
                    <div key={day} className={`calendar-cell ${holiday ? 'holiday' : ''}`}>
                      <span className="calendar-day">{day}</span>
                      {holiday && <span className="calendar-holiday-name">{holiday.name}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title"><Calendar size={20} />Upcoming Holidays</h3></div>
          <div className="card-body">
            {holidays.filter((h) => new Date(h.start_date) >= new Date()).length > 0 ? (
              <div className="holiday-list">
                {holidays.filter((h) => new Date(h.start_date) >= new Date()).slice(0, 10).map((holiday) => (
                  <div key={holiday.id} className="holiday-item">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-medium">{holiday.name}</span>
                      <Badge variant={getHolidayTypeColor(holiday.holiday_type)}>{holiday.holiday_type}</Badge>
                    </div>
                    <div className="text-sm text-muted">
                      {holiday.start_date === holiday.end_date ? holiday.start_date : `${holiday.start_date} - ${holiday.end_date}`}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state"><p>No upcoming holidays</p></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
