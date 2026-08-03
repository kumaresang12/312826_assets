import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_attendance_records, 
  create_attendance_record, 
  update_attendance_record, 
  delete_attendance_record,
  get_classes,
  get_students,
  get_attendance_summary
} from '../api-client';
import type { 
  AttendanceResponse, 
  CreateAttendanceRequest, 
  UpdateAttendanceRequest, 
  AttendanceListParams, 
  ClassResponse,
  StudentResponse,
  Status
} from '../types';
import { STATUS_OPTIONS } from '../types';

export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<CreateAttendanceRequest>({
    student_id: '',
    class_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Present',
    remarks: null,
    marked_by: 'current-user-id'
  });
  const [filters, setFilters] = useState<AttendanceListParams>({
    student_id: searchParams.get('student_id') || undefined
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadRecords = async (params: AttendanceListParams = {}) => {
    try {
      const response = await get_attendance_records(params);
      setRecords(response.attendance_records);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const loadStudents = async (classId?: string) => {
    try {
      const response = await get_students(classId ? { class_id: classId } : {});
      setStudents(response.students);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadRecords(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRecord = await create_attendance_record(form);
      setRecords([...records, newRecord]);
      setShowModal(false);
      setForm({
        student_id: '',
        class_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'Present',
        remarks: null,
        marked_by: 'current-user-id'
      });
      setToast('Attendance record created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRecord) return;

    try {
      const updateData: UpdateAttendanceRequest = {
        status: form.status,
        remarks: form.remarks || null
      };
      const updatedRecord = await update_attendance_record(editRecord.id, updateData);
      setRecords(records.map(r => r.id === editRecord.id ? updatedRecord : r));
      setShowModal(false);
      setEditRecord(null);
      setToast('Attendance record updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return;

    try {
      await delete_attendance_record(id);
      setRecords(records.filter(r => r.id !== id));
      setToast('Attendance record deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (recordId: string, newStatus: Status) => {
    try {
      const updatedRecord = await update_attendance_record(recordId, { status: newStatus });
      setRecords(records.map(r => r.id === recordId ? updatedRecord : r));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleExport = async () => {
    try {
      const response = await get_attendance_summary({ ...filters, format: 'csv' });
      setToast('Export started - check your downloads');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setEditRecord(null);
    setForm({
      student_id: '',
      class_id: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Present',
      remarks: null,
      marked_by: 'current-user-id'
    });
    setShowModal(true);
  };

  const openEditModal = (record: AttendanceResponse) => {
    setEditRecord(record);
    setForm({
      student_id: record.student_id,
      class_id: record.class_id,
      date: record.date,
      status: record.status,
      remarks: record.remarks,
      marked_by: record.marked_by
    });
    setShowModal(true);
  };

  const getStatusBadge = (status: Status, recordId: string) => {
    const getBadgeClass = (s: Status) => {
      switch (s) {
        case 'Present': return 'badge-success';
        case 'Absent': return 'badge-error';
        case 'Leave': return 'badge-info';
        case 'Sick Leave': return 'badge-warning';
        case 'Half-day': return 'badge-warning';
        default: return 'badge-secondary';
      }
    };

    return (
      <select
        className={`badge ${getBadgeClass(status)}`}
        value={status}
        onChange={(e) => handleStatusChange(recordId, e.target.value as Status)}
        style={{ border: 'none', cursor: 'pointer' }}
      >
        {STATUS_OPTIONS.map(s => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    );
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date', render: (value) => new Date(value as string).toLocaleDateString() },
    { key: 'student_name', header: 'Student', render: (value) => value || 'Unknown Student' },
    { key: 'class_name', header: 'Class', render: (value) => value || 'Unknown Class' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => getStatusBadge(value as Status, row.id)
    },
    { key: 'remarks', header: 'Remarks', render: (value) => value || '-' },
    { key: 'marked_by_name', header: 'Marked By', render: (value) => value || 'Unknown' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-primary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading attendance records...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleExport}>
            Export CSV
          </button>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Mark Attendance
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="filters">
            <select
              className="filter-input"
              value={filters.class_id || ''}
              onChange={(e) => {
                const classId = e.target.value || undefined;
                setFilters({ ...filters, class_id: classId });
                if (classId) loadStudents(classId);
              }}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
            <input
              type="date"
              className="filter-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              placeholder="From Date"
            />
            <input
              type="date"
              className="filter-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              placeholder="To Date"
            />
            <select
              className="filter-input"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as Status || undefined })}
            >
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <DataTable data={records} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editRecord ? 'Edit Attendance' : 'Mark Attendance'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={editRecord ? handleEdit : handleCreate}>
                {!editRecord && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Class *</label>
                      <select
                        className="form-select"
                        value={form.class_id}
                        onChange={(e) => {
                          setForm({ ...form, class_id: e.target.value });
                          if (e.target.value) loadStudents(e.target.value);
                        }}
                        required
                      >
                        <option value="">Select Class</option>
                        {classes.map(cls => (
                          <option key={cls.id} value={cls.id}>{cls.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Student *</label>
                      <select
                        className="form-select"
                        value={form.student_id}
                        onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                        required
                      >
                        <option value="">Select Student</option>
                        {students.filter(s => !form.class_id || s.class_id === form.class_id).map(student => (
                          <option key={student.id} value={student.id}>
                            {student.first_name} {student.last_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value })}
                        required
                      />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
                    required
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <textarea
                    className="form-textarea"
                    value={form.remarks || ''}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value || null })}
                    rows={3}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editRecord ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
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