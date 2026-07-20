import { useState, useEffect } from 'react';
import { get_doctor_schedules, create_doctor_schedule, update_doctor_schedule, delete_doctor_schedule, get_doctors } from '../api-client';
import DataTable from '../components/DataTable';
import type { DoctorSchedule, CreateDoctorSchedule, UpdateDoctorSchedule, DoctorScheduleListParams, Doctor } from '../types';

interface Column<T> {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

export default function DoctorSchedulesPage() {
  const [schedules, setSchedules] = useState<DoctorSchedule[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<DoctorSchedule | null>(null);
  const [filters, setFilters] = useState<DoctorScheduleListParams>({});
  const [createForm, setCreateForm] = useState<CreateDoctorSchedule>({
    doctor_id: '',
    day_of_week: 1,
    start_time: '09:00',
    end_time: '17:00',
    slot_duration_minutes: 30,
    buffer_minutes: 5,
    max_appointments_per_day: 16
  });
  const [editForm, setEditForm] = useState<UpdateDoctorSchedule>({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slotOptions = [15, 30, 45, 60, 90, 120];

  useEffect(() => {
    loadSchedules();
    loadDoctors();
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [filters]);

  const loadSchedules = async () => {
    try {
      setLoading(true);
      const data = await get_doctor_schedules(filters);
      setSchedules(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDoctors = async () => {
    try {
      const data = await get_doctors();
      setDoctors(data);
    } catch (error) {
      console.error('Failed to load doctors:', error);
    }
  };

  const handleRefresh = () => {
    loadSchedules();
  };

  const handleCreate = async () => {
    try {
      setProcessing(true);
      const newSchedule = await create_doctor_schedule(createForm);
      setSchedules([...schedules, newSchedule]);
      setShowCreateModal(false);
      setCreateForm({
        doctor_id: '',
        day_of_week: 1,
        start_time: '09:00',
        end_time: '17:00',
        slot_duration_minutes: 30,
        buffer_minutes: 5,
        max_appointments_per_day: 16
      });
      setToast('Doctor schedule created successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleEdit = async () => {
    if (!editingSchedule) return;
    
    try {
      setProcessing(true);
      const updatedSchedule = await update_doctor_schedule(editingSchedule.id, editForm);
      setSchedules(schedules.map(s => s.id === updatedSchedule.id ? updatedSchedule : s));
      setShowEditModal(false);
      setEditingSchedule(null);
      setEditForm({});
      setToast('Doctor schedule updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this schedule?')) {
      return;
    }

    try {
      await delete_doctor_schedule(id);
      setSchedules(schedules.filter(s => s.id !== id));
      setToast('Doctor schedule deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleToggleActive = async (schedule: DoctorSchedule) => {
    try {
      const updatedSchedule = await update_doctor_schedule(schedule.id, { active: !schedule.active });
      setSchedules(schedules.map(s => s.id === updatedSchedule.id ? updatedSchedule : s));
      setToast(`Schedule ${updatedSchedule.active ? 'activated' : 'deactivated'}`);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (schedule: DoctorSchedule) => {
    setEditingSchedule(schedule);
    setEditForm({
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      slot_duration_minutes: schedule.slot_duration_minutes,
      buffer_minutes: schedule.buffer_minutes,
      max_appointments_per_day: schedule.max_appointments_per_day,
      active: schedule.active
    });
    setShowEditModal(true);
  };

  const columns: Column<DoctorSchedule>[] = [
    { key: 'doctor_name', header: 'Doctor' },
    {
      key: 'day_of_week',
      header: 'Day',
      render: (value: DoctorSchedule[keyof DoctorSchedule]) => dayNames[Number(value)]
    },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'slot_duration_minutes', header: 'Slot Duration' },
    { key: 'max_appointments_per_day', header: 'Max Appointments' },
    {
      key: 'active',
      header: 'Status',
      render: (value: DoctorSchedule[keyof DoctorSchedule], row: DoctorSchedule) => (
        <button
          onClick={() => handleToggleActive(row)}
          className={`btn btn-sm ${value ? 'btn-primary' : 'btn-secondary'}`}
        >
          {value ? 'Active' : 'Inactive'}
        </button>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: DoctorSchedule[keyof DoctorSchedule], row: DoctorSchedule) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-secondary btn-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn btn-danger btn-sm"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctor Schedules</h1>
        <p className="page-description">Manage doctor availability and time slots</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
          <div className="actions">
            <button onClick={handleRefresh} className="btn btn-secondary btn-sm">
              Refresh
            </button>
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
              +Add Schedule
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Doctor</label>
              <select
                className="select"
                value={filters.doctor_id || ''}
                onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value || undefined })}
              >
                <option value="">All</option>
                {doctors.map(doctor => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.first_name} {doctor.last_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Schedules ({schedules.length})</h2>
        </div>
        <div className="card-content">
          <DataTable
            data={schedules}
            columns={columns}
            loading={loading}
            emptyMessage="No doctor schedules found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Doctor Schedule</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label required">Doctor</label>
                <select
                  className="form-input"
                  value={createForm.doctor_id}
                  onChange={(e) => setCreateForm({ ...createForm, doctor_id: e.target.value })}
                >
                  <option value="">Select Doctor</option>
                  {doctors.map(doctor => (
                    <option key={doctor.id} value={doctor.id}>
                      Dr. {doctor.first_name} {doctor.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Day of Week</label>
                <select
                  className="form-input"
                  value={createForm.day_of_week}
                  onChange={(e) => setCreateForm({ ...createForm, day_of_week: Number(e.target.value) })}
                >
                  {dayNames.map((day, index) => (
                    <option key={index} value={index}>{day}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Start Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={createForm.start_time}
                  onChange={(e) => setCreateForm({ ...createForm, start_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">End Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={createForm.end_time}
                  onChange={(e) => setCreateForm({ ...createForm, end_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Slot Duration (minutes)</label>
                <select
                  className="form-input"
                  value={createForm.slot_duration_minutes}
                  onChange={(e) => setCreateForm({ ...createForm, slot_duration_minutes: Number(e.target.value) })}
                >
                  {slotOptions.map(minutes => (
                    <option key={minutes} value={minutes}>{minutes} minutes</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Buffer Minutes</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="60"
                  value={createForm.buffer_minutes}
                  onChange={(e) => setCreateForm({ ...createForm, buffer_minutes: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Max Appointments Per Day</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="50"
                  value={createForm.max_appointments_per_day}
                  onChange={(e) => setCreateForm({ ...createForm, max_appointments_per_day: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setShowCreateModal(false)}
                className="btn btn-secondary"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                className="btn btn-primary"
                disabled={processing || !createForm.doctor_id}
              >
                {processing ? 'Creating...' : 'Create Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingSchedule && (
        <div className="modal-backdrop" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Doctor Schedule</h3>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Day of Week</label>
                <select
                  className="form-input"
                  value={editForm.day_of_week ?? editingSchedule.day_of_week}
                  onChange={(e) => setEditForm({ ...editForm, day_of_week: Number(e.target.value) })}
                >
                  {dayNames.map((day, index) => (
                    <option key={index} value={index}>{day}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={editForm.start_time ?? editingSchedule.start_time}
                  onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={editForm.end_time ?? editingSchedule.end_time}
                  onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Slot Duration (minutes)</label>
                <select
                  className="form-input"
                  value={editForm.slot_duration_minutes ?? editingSchedule.slot_duration_minutes}
                  onChange={(e) => setEditForm({ ...editForm, slot_duration_minutes: Number(e.target.value) })}
                >
                  {slotOptions.map(minutes => (
                    <option key={minutes} value={minutes}>{minutes} minutes</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Buffer Minutes</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="60"
                  value={editForm.buffer_minutes ?? editingSchedule.buffer_minutes}
                  onChange={(e) => setEditForm({ ...editForm, buffer_minutes: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Appointments Per Day</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="50"
                  value={editForm.max_appointments_per_day ?? editingSchedule.max_appointments_per_day}
                  onChange={(e) => setEditForm({ ...editForm, max_appointments_per_day: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setShowEditModal(false)}
                className="btn btn-secondary"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={handleEdit}
                className="btn btn-primary"
                disabled={processing}
              >
                {processing ? 'Updating...' : 'Update Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}