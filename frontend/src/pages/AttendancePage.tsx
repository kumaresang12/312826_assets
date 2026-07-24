import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_attendance_records, mark_attendance, update_attendance, get_classes, get_users } from '../api-client';
import type { AttendanceResponse, AttendanceRequest, AttendanceListParams, ClassResponse, UserResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';

function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<AttendanceRequest>({
    student_id: '',
    class_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    notes: ''
  });
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_attendance_records(params);
      setAttendance(response.records);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_users({ role: 'student' });
      setStudents(response.users);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    const params = { ...filters };
    if (selectedStatuses.length > 0) {
      params.status = selectedStatuses;
    }
    loadAttendance(params);
  }, [filters, selectedStatuses]);

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRecord = await mark_attendance(form);
      setAttendance(prev => [...prev, newRecord]);
      setShowCreateModal(false);
      setForm({
        student_id: '',
        class_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present',
        notes: ''
      });
      setToast('Attendance marked successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    try {
      const updatedRecord = await update_attendance(selectedRecord.id, form);
      setAttendance(prev => prev.map(a => a.id === selectedRecord.id ? updatedRecord : a));
      setShowEditModal(false);
      setSelectedRecord(null);
      setToast('Attendance updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (record: AttendanceResponse) => {
    setSelectedRecord(record);
    setForm({
      student_id: record.student_id,
      class_id: record.class_id,
      date: record.date,
      status: record.status,
      notes: record.notes || ''
    });
    setShowEditModal(true);
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    setSelectedStatuses(prev => 
      checked 
        ? [...prev, status]
        : prev.filter(s => s !== status)
    );
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'marked_by_name', header: 'Marked By' },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-subtitle">Mark and manage attendance</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value || undefined }))}
          >
            <option value="">All Classes</option>
            {classes.map(classItem => (
              <option key={classItem.id} value={classItem.id}>
                {classItem.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            className="input"
            type="date"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            className="input"
            type="date"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  className="checkbox"
                  type="checkbox"
                  id={`status-${status}`}
                  checked={selectedStatuses.includes(status)}
                  onChange={(e) => handleStatusChange(status, e.target.checked)}
                />
                <label htmlFor={`status-${status}`}>{status}</label>
              </div>
            ))}
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Mark Attendance
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading attendance...</div>
      ) : (
        <DataTable data={attendance} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    required
                    value={form.class_id}
                    onChange={(e) => setForm(prev => ({ ...prev, class_id: e.target.value }))}
                  >
                    <option value="">Select Class</option>
                    {classes.map(classItem => (
                      <option key={classItem.id} value={classItem.id}>
                        {classItem.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    className="form-input"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Mark Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Attendance</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    required
                    value={form.class_id}
                    onChange={(e) => setForm(prev => ({ ...prev, class_id: e.target.value }))}
                  >
                    <option value="">Select Class</option>
                    {classes.map(classItem => (
                      <option key={classItem.id} value={classItem.id}>
                        {classItem.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    className="form-input"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default AttendancePage;