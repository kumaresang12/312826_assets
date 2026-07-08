import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_attendance_records, create_attendance_record, update_attendance_record, get_classes, get_students } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, CreateAttendanceRequest, ClassResponse, StudentResponse } from '../types';

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<CreateAttendanceRequest>({
    student_id: '',
    class_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_attendance_records(params);
      setAttendance(response.attendance);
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
      console.error('Failed to load classes:', error);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_students();
      setStudents(response.students);
    } catch (error) {
      console.error('Failed to load students:', error);
    }
  };

  useEffect(() => {
    loadAttendance(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof AttendanceListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        const updated = await update_attendance_record(editingRecord.id, form);
        setAttendance(prev => prev.map(a => a.id === updated.id ? updated : a));
        setToast('Attendance record updated successfully');
      } else {
        const created = await create_attendance_record(form);
        setAttendance(prev => [...prev, created]);
        setToast('Attendance record created successfully');
      }
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (record: AttendanceResponse) => {
    setEditingRecord(record);
    setForm({
      student_id: record.student_id,
      class_id: record.class_id,
      date: record.date,
      status: record.status,
      notes: record.notes || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setForm({
      student_id: '',
      class_id: '',
      date: new Date().toISOString().split('T')[0],
      status: 'present'
    });
    setEditingRecord(null);
    setShowModal(false);
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'date',
      header: 'Date',
      render: (date) => date ? new Date(date).toLocaleDateString() : '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => (
        <span className={`badge badge-${status}`}>
          {String(status)}
        </span>
      )
    },
    {
      key: 'check_in_time',
      header: 'Check-in Time',
      render: (time) => time ? new Date(time).toLocaleTimeString() : '-'
    },
    {
      key: 'check_in_method',
      header: 'Method',
      render: (method) => String(method)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-secondary">
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Add Record
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters">
            <select
              className="select"
              value={filters.class_id || ''}
              onChange={(e) => handleFilterChange('class_id', e.target.value)}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
            <select
              className="select"
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
            <input
              type="date"
              className="input"
              value={filters.date_from || ''}
              onChange={(e) => handleFilterChange('date_from', e.target.value)}
              placeholder="From Date"
            />
            <input
              type="date"
              className="input"
              value={filters.date_to || ''}
              onChange={(e) => handleFilterChange('date_to', e.target.value)}
              placeholder="To Date"
            />
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Status</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={attendance}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance records found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingRecord ? 'Edit Attendance' : 'Add Attendance Record'}
              </h2>
              <button onClick={resetForm} className="modal-close">
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="label">Student *</label>
                  <select
                    className="form-input"
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.student_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Class *</label>
                  <select
                    className="form-input"
                    value={form.class_id}
                    onChange={(e) => setForm(prev => ({ ...prev, class_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.teacher_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date}
                    onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="label">Status *</label>
                  <select
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    <option value="present">Present</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                    <option value="excused">Excused</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Notes</label>
                  <textarea
                    className="form-input"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={resetForm} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRecord ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}