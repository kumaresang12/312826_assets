import React, { useState, useEffect } from 'react'
import { get_calendar } from '../api-client'
import type { CalendarEventResponse, CalendarParams } from '../types'

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [filters, setFilters] = useState<Omit<CalendarParams, 'start_date' | 'end_date'>>({})

  const loadCalendar = async (date: Date, filterParams: Omit<CalendarParams, 'start_date' | 'end_date'> = {}) => {
    try {
      setLoading(true)
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1)
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0)
      
      const params: CalendarParams = {
        start_date: startOfMonth.toISOString().split('T')[0],
        end_date: endOfMonth.toISOString().split('T')[0],
        ...filterParams
      }
      
      const eventData = await get_calendar(params)
      setEvents(eventData)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCalendar(currentDate, filters)
  }, [currentDate, filters])

  const handleFilterChange = (key: keyof Omit<CalendarParams, 'start_date' | 'end_date'>, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())
    
    const days = []
    const current = new Date(startDate)
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    
    return days
  }

  const getEventsForDay = (day: Date) => {
    const dayStr = day.toISOString().split('T')[0]
    return events.filter(event => {
      const startDate = event.start_date
      const endDate = event.end_date
      return dayStr >= startDate && dayStr <= endDate
    })
  }

  const getLeaveTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'annual': return 'badge-annual'
      case 'sick': return 'badge-sick'
      case 'maternity': return 'badge-maternity'
      case 'paternity': return 'badge-paternity'
      case 'compassionate': return 'badge-compassionate'
      default: return 'badge-annual'
    }
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const days = getDaysInMonth(currentDate)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Calendar</h1>
        <p className="page-description">View team leave schedule and availability</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by department..."
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Team ID</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by team ID..."
            value={filters.team_id || ''}
            onChange={(e) => handleFilterChange('team_id', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <button className="button button-secondary" onClick={() => navigateMonth('prev')}>
            ← Previous
          </button>
          <h2 style={{ margin: 0 }}>
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h2>
          <button className="button button-secondary" onClick={() => navigateMonth('next')}>
            Next →
          </button>
        </div>

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="calendar-grid">
            {dayNames.map(day => (
              <div key={day} className="calendar-day" style={{ fontWeight: 'bold', backgroundColor: 'var(--gray-100)' }}>
                {day}
              </div>
            ))}
            {days.map((day, index) => {
              const dayEvents = getEventsForDay(day)
              const isCurrentMonth = day.getMonth() === currentDate.getMonth()
              
              return (
                <div 
                  key={index} 
                  className="calendar-day"
                  style={{ 
                    opacity: isCurrentMonth ? 1 : 0.5,
                    backgroundColor: isCurrentMonth ? 'var(--white)' : 'var(--gray-50)'
                  }}
                >
                  <div className="calendar-day-number">{day.getDate()}</div>
                  {dayEvents.map((event, eventIndex) => (
                    <div 
                      key={eventIndex}
                      className="calendar-event"
                      title={`${event.employee_name} - ${event.leave_type} (${event.status})`}
                    >
                      <span className={`badge ${getLeaveTypeBadgeClass(event.leave_type)}`} style={{ fontSize: '10px' }}>
                        {event.employee_name.split(' ')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {error && <div className="toast toast-error">{error}</div>}

      {events.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Leave Summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {events.map((event, index) => (
              <div key={index} style={{ padding: '12px', border: '1px solid var(--gray-200)', borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong>{event.employee_name}</strong>
                  <span className={`badge ${getLeaveTypeBadgeClass(event.leave_type)}`}>
                    {event.leave_type}
                  </span>
                </div>
                <div style={{ fontSize: '14px', color: 'var(--gray-600)' }}>
                  {new Date(event.start_date).toLocaleDateString()} - {new Date(event.end_date).toLocaleDateString()}
                </div>
                {event.department && (
                  <div style={{ fontSize: '12px', color: 'var(--gray-500)', marginTop: '4px' }}>
                    {event.department}
                  </div>
                )}
                {event.half_day && (
                  <div style={{ fontSize: '12px', color: 'var(--primary)', marginTop: '4px' }}>
                    Half Day
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}