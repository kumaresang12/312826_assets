import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_appointments, get_students, get_advisors, create_appointment, update_appointment, delete_appointment } from '../api-client'
import type { Appointment, AppointmentCreate, AppointmentUpdate, AppointmentsListParams, Student, Advisor } from '../types'
import { MEETING_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [filters, setFilters] = useState<AppointmentsListParams>({});
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const loadData = async (params: AppointmentsListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_appointments(params);
      setAppointments(data.items);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudentsAndAdvisors = async () => {
    try {
      const [studentsData, advisorsData] = await Promise.all([
        get_students({ page_size: 100 }),
        get_advisors({ page_size: 100 })
      ]);
      setStudents(studentsData.items);
      setAdvisors(advisorsData.items);
    } catch (e) {
      console.error('Failed to load data:', e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadStudentsAndAdvisors();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const updateFilters = (newFilters: Partial<AppointmentsListParams>) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handleCreateSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: AppointmentCreate = {
      student_id: formData.get('student_id') as string,
      advisor_id: formData.get('advisor_id') as string,
      scheduled_date: formData.get('scheduled_date') as string,
      scheduled_time: formData.get('scheduled_time') as string,
      duration_minutes: Number(formData.get('duration_minutes')),
      meeting_type: formData.get('meeting_type') as 'in_person' | 'video' | 'phone',
      meeting_location: formData.get('meeting_location') as string || null,
      agenda: formData.get('agenda') as string || null
    };
    
    try {
      await create_appointment(data);
      setShowCreateModal(false);
      setToast('Appointment scheduled successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!editingAppointment) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: AppointmentUpdate = {
      scheduled_date: formData.get('scheduled_date') as string,
      scheduled_time: formData.get('scheduled_time') as string,
      duration_minutes: Number(formData.get('duration_minutes')),
      meeting_type: formData.get('meeting_type') as 'in_person' | 'video' | 'phone',
      meeting_location: formData.get('meeting_location') as string || null,
      agenda: formData.get('agenda') as string || null,
      notes: formData.get('notes') as string || null,
      status: formData.get('status') as 'scheduled' | 'completed' | 'cancelled' | 'no_show'
    };
    
    try {
      const updated = await update_appointment(editingAppointment.id, data);
      setEditingAppointment(null);
      setToast('Appointment updated successfully');
      setAppointments(appointments.map(a => a.id === updated.id ? updated : a));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleComplete = async (appointment: Appointment) => {
    try {
      const updated = await update_appointment(appointment.id, { status: 'completed' });
      setToast('Appointment marked as completed');
      setAppointments(appointments.map(a => a.id === updated.id ? updated : a));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCancel = async (appointment: Appointment) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      await delete_appointment(appointment.id);
      setToast('Appointment cancelled');
      setAppointments(appointments.filter(a => a.id !== appointment.id));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  };

  const getAdvisorName = (advisorId: string) => {
    const advisor = advisors.find(a => a.id === advisorId);
    return advisor ? `${advisor.first_name} ${advisor.last_name}` : 'Unknown';
  };

  const columns: Column<Appointment>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value: Appointment[keyof Appointment]) => getStudentName(String(value))
    },
    {
      key: 'advisor_id',
      header: 'Advisor',
      render: (value: Appointment[keyof Appointment]) => getAdvisorName(String(value))
    },
    { key: 'scheduled_date', header: 'Date', render: (value: Appointment[keyof Appointment]) => new Date(String(value)).toLocaleDateString() },
    { key: 'scheduled_time', header: 'Time' },
    { key: 'meeting_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value: Appointment[keyof Appointment]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value: Appointment[keyof Appointment], row: Appointment) => (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={() => setEditingAppointment(row)}>
            Edit
          </button>
          {row.status === 'scheduled' && (
            <>
              <button className="btn btn-success" onClick={() => handleComplete(row)}>
                Complete
              </button>
              <button className="btn btn-error" onClick={() => handleCancel(row)}>
                Cancel
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  if (loading && appointments.length === 0) {
    return <div className="loading">Loading appointments...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <p className="page-subtitle">Schedule and manage student-advisor meetings</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search by student..."
            className="input"
            value={filters.student_id || ''}
            onChange={(e) => updateFilters({ student_id: e.target.value || undefined })}
          />
          <select
            className="select"
            value={filters.advisor_id || ''}
            onChange={(e) => updateFilters({ advisor_id: e.target.value || undefined })}
          >
            <option value="">All Advisors</option>
            {advisors.map(a => (
              <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value || undefined })}
          >
            <option value="">All Status</option>
            {APPOINTMENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            className="input"
            placeholder="From Date"
            value={filters.date_from || ''}
            onChange={(e) => updateFilters({ date_from: e.target.value || undefined })}
          />
          <input
            type="date"
            className="input"
            placeholder="To Date"
            value={filters.date_to || ''}
            onChange={(e) => updateFilters({ date_to: e.target.value || undefined })}
          />
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Schedule Appointment
          </button>
        </div>

        {error && <div className="toast error">{error}</div>}

        <DataTable data={appointments} columns={columns} />

        {pagination.pages > 1 && (
          <div className="pagination">
            <button
              className="btn btn-outline"
              disabled={pagination.page === 1}
              onClick={() => updateFilters({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn btn-outline"
              disabled={pagination.page === pagination.pages}
              onClick={() => updateFilters({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Schedule Appointment</h2>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select name="student_id" className="form-select" required>
                  <option value="">Select Student</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Advisor *</label>
                <select name="advisor_id" className="form-select" required>
                  <option value="">Select Advisor</option>
                  {advisors.map(a => (
                    <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input type="date" name="scheduled_date" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">Time *</label>
                <input type="time" name="scheduled_time" className="form-input" required />
              </div>
              <div className="form-group">
                <label className="form-label">Duration</label>
                <select name="duration_minutes" className="form-select">
                  <option value="15">15 minutes</option>
                  <option value="30" selected>30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                  <option value="90">90 minutes</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Meeting Type</label>
                <select name="meeting_type" className="form-select">
                  <option value="in_person" selected>In Person</option>
                  <option value="video">Video Call</option>
                  <option value="phone">Phone Call</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" name="meeting_location" className="form-input" placeholder="Office, Zoom link, etc." />
              </div>
              <div className="form-group">
                <label className="form-label">Agenda</label>
                <textarea name="agenda" className="form-textarea" placeholder="Meeting topics and goals..."></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingAppointment && (
        <div className="modal-overlay" onClick={() => setEditingAppointment(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Appointment</h2>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Student</label>
                <input type="text" className="form-input" value={getStudentName(editingAppointment.student_id)} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Advisor</label>
                <input type="text" className="form-input" value={getAdvisorName(editingAppointment.advisor_id)} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input type="date" name="scheduled_date" className="form-input" defaultValue={editingAppointment.scheduled_date} required />
              </div>
              <div className="form-group">
                <label className="form-label">Time *</label>
                <input type="time" name="scheduled_time" className="form-input" defaultValue={editingAppointment.scheduled_time} required />
              </div>
              <div className="form-group">
                <label className="form-label">Duration</label>
                <select name="duration_minutes" className="form-select" defaultValue={editingAppointment.duration_minutes}>
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                  <option value="90">90 minutes</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Meeting Type</label>
                <select name="meeting_type" className="form-select" defaultValue={editingAppointment.meeting_type}>
                  {MEETING_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input type="text" name="meeting_location" className="form-input" defaultValue={editingAppointment.meeting_location || ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Agenda</label>
                <textarea name="agenda" className="form-textarea" defaultValue={editingAppointment.agenda || ''}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea name="notes" className="form-textarea" defaultValue={editingAppointment.notes || ''}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select name="status" className="form-select" defaultValue={editingAppointment.status}>
                  {APPOINTMENT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditingAppointment(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}