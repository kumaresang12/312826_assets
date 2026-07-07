import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_schedules, create_schedule, update_schedule, delete_schedule, get_employees } from '../api-client';
import type { 
  ScheduleResponse, 
  ScheduleListParams, 
  CreateScheduleInput,
  EmployeeResponse 
} from '../types';

function SchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ScheduleListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleResponse | null>(null);
  const [form, setForm] = useState<CreateScheduleInput>({
    employee_id: '',
    shift_date: '',
    start_time: '',
    end_time: '',
    break_duration_minutes: 30,
    notes: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadSchedules = async (params: ScheduleListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_schedules(params);
      setSchedules(response.schedules);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ page_size: 1000 });
      setEmployees(response.employees);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadSchedules(filters);
  }, [filters]);

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleFilterChange = (key: keyof ScheduleListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSchedule) {
        const updated = await update_schedule(editingSchedule.id, form);
        setSchedules(prev => prev.map(sched => sched.id === updated.id ? updated : sched));
        setToast('Schedule updated successfully');
      } else {
        const created = await create_schedule(form);
        setSchedules(prev => [created, ...prev]);
        setToast('Schedule created successfully');
      }
      setShowModal(false);
      setEditingSchedule(null);
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (schedule: ScheduleResponse) => {
    setEditingSchedule(schedule);
    setForm({
      employee_id: schedule.employee_id,
      shift_date: schedule.shift_date,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      break_duration_minutes: schedule.break_duration_minutes,
      notes: schedule.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await delete_schedule(id);
        setSchedules(prev => prev.filter(sched => sched.id !== id));
        setToast('Schedule deleted successfully');
      } catch (error) {
        setToast((error as Error).message);
      }
    }
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      shift_date: '',
      start_time: '',
      end_time: '',
      break_duration_minutes: 30,
      notes: ''
    });
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = Number(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const columns: Column<ScheduleResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'shift_date', header: 'Date' },
    { 
      key: 'start_time', 
      header: 'Start Time',
      render: (value) => formatTime(String(value))
    },
    { 
      key: 'end_time', 
      header: 'End Time',
      render: (value) => formatTime(String(value))
    },
    { 
      key: 'scheduled_hours', 
      header: 'Scheduled Hours',
      render: (value) => Number(value).toFixed(2)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Schedules</h1>
        <p className="page-subtitle">Manage employee shift schedules</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Shift Schedules</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => { resetForm(); setShowModal(true); }}
            >
              + Add Schedule
            </button>
          </div>
        </div>

        <div className="card-content">
          <div className="filters-row">
            <div className="filter-group">
              <label className="filter-label">Employee</label>
              <select
                className="form-select"
                value={filters.employee_id || ''}
                onChange={(e) => handleFilterChange('employee_id', e.target.value)}
              >
                <option value="">All Employees</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Department</label>
              <input
                type="text"
                className="form-input"
                placeholder="Department"
                value={filters.department || ''}
                onChange={(e) => handleFilterChange('department', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>

          <DataTable
            data={schedules}
            columns={columns}
            loading={loading}
            emptyMessage="No schedules found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingSchedule ? 'Edit Schedule' : 'Add Schedule'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => { setShowModal(false); setEditingSchedule(null); }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Employee *</label>
                  <select
                    className="form-select"
                    required
                    value={form.employee_id}
                    onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
                  >
                    <option value="">Select Employee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Shift Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={form.shift_date}
                    onChange={(e) => setForm(prev => ({ ...prev, shift_date: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    required
                    value={form.start_time}
                    onChange={(e) => setForm(prev => ({ ...prev, start_time: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="time"
                    className="form-input"
                    required
                    value={form.end_time}
                    onChange={(e) => setForm(prev => ({ ...prev, end_time: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Break Duration (minutes) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    value={form.break_duration_minutes}
                    onChange={(e) => setForm(prev => ({ ...prev, break_duration_minutes: Number(e.target.value) }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingSchedule(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSchedule ? 'Update' : 'Create'} Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default SchedulesPage;