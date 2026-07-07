import React, { useState, useEffect } from 'react';
import { get_student_attendance } from '../api-client';
import type { AttendanceListParams, AttendanceRecord, AttendanceListResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AttendancePage() {
  const [data, setData] = useState<AttendanceListResponse>({ data: [], total: 0, page: 1, page_size: 30 });
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<AttendanceRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const studentId = localStorage.getItem('student_id') || '';

  const loadData = async (params: AttendanceListParams = {}) => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await get_student_attendance(studentId, params);
      setData(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, studentId]);

  const handleFilterChange = (key: keyof AttendanceListParams, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    try {
      const response = await get_student_attendance(studentId, { ...filters, page_size: 1000 });
      const csv = [
        'Date,Status,Arrival Time,Departure Time,Minutes Late,Notes',
        ...response.data.map(record => [
          record.date,
          record.status,
          record.arrival_time || '',
          record.departure_time || '',
          record.minutes_late || '',
          record.notes || ''
        ].join(','))
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast('Attendance data exported successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'arrival_time', header: 'Arrival Time' },
    { key: 'departure_time', header: 'Departure Time' },
    { key: 'minutes_late', header: 'Minutes Late' },
    { key: 'notes', header: 'Notes' }
  ];

  const generateCalendar = () => {
    const attendanceMap = new Map();
    data.data.forEach(record => {
      attendanceMap.set(record.date, record);
    });

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Header
    dayNames.forEach(day => {
      days.push(<div key={day} className="calendar-header">{day}</div>);
    });

    // Calendar days
    const current = new Date(startDate);
    while (days.length < 49) { // 7 header + 42 days = 49 total
      const dateStr = current.toISOString().split('T')[0];
      const record = attendanceMap.get(dateStr);
      const isCurrentMonth = current.getMonth() === currentMonth;
      
      days.push(
        <div
          key={dateStr}
          className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${record ? `has-data ${record.status}` : ''}`}
          onClick={() => record && setSelectedDay(record)}
        >
          {current.getDate()}
        </div>
      );
      
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="page-title">Attendance Dashboard</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={handleExport}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="card" style={{ color: 'var(--error)' }}>
          {error}
        </div>
      ) : (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Monthly Calendar View</h3>
            <div className="calendar">
              {generateCalendar()}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>
              Attendance Records ({data.total} total)
            </h3>
            <DataTable
              data={data.data}
              columns={columns}
              emptyMessage="No attendance records found for the selected filters."
            />
          </div>
        </>
      )}

      {selectedDay && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Day Details - {selectedDay.date}</h3>
              <button className="close-btn" onClick={() => setSelectedDay(null)}>&times;</button>
            </div>
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <strong>Status:</strong>{' '}
                <span className={`status-pill status-${selectedDay.status}`}>
                  {selectedDay.status}
                </span>
              </div>
              {selectedDay.arrival_time && (
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Arrival Time:</strong> {selectedDay.arrival_time}
                </div>
              )}
              {selectedDay.departure_time && (
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Departure Time:</strong> {selectedDay.departure_time}
                </div>
              )}
              {selectedDay.minutes_late && (
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Minutes Late:</strong> {selectedDay.minutes_late}
                </div>
              )}
              {selectedDay.notes && (
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Notes:</strong> {selectedDay.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('failed') ? 'error' : ''}`}>
          {toast}
          <button
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}