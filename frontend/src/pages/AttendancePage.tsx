import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { AttendanceRecord, CreateAttendanceRequest, AttendanceListParams, ATTENDANCE_STATUS_OPTIONS } from '../types';
import { get_attendance_records, create_attendance_record, update_attendance_record } from '../api-client';

function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CreateAttendanceRequest>({
    student_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present'
  });

  useEffect(() => {
    loadRecords();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRecords = async () => {
    try {
      setLoading(true);
      const response = await get_attendance_records(filters);
      setRecords(response.records);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const newRecord = await create_attendance_record(form);
      setRecords(prev => [newRecord, ...prev]);
      setShowCreateModal(false);
      setForm({
        student_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present'
      });
      setToast('Attendance record created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    try {
      setSaving(true);
      const updatedRecord = await update_attendance_record(editingRecord.id, form);
      setRecords(prev => prev.map(r => r.id === updatedRecord.id ? updatedRecord : r));
      setShowEditModal(false);
      setEditingRecord(null);
      setToast('Attendance record updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setForm({
      student_id: record.student_id,
      date: record.date,
      status: record.status,
      check_in_time: record.check_in_time,
      notes: record.notes
    });
    setShowEditModal(true);
  };

  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_id', header: 'Student ID' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'check_in_time', header: 'Check In' },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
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
        <p className="page-subtitle">Track and manage student attendance records</p>
      </div>

      {error && (
        <div className="error-message">
          Error loading attendance records: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Records</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Mark Attendance
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input
                type="date"
                value={filters.date || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value || undefined }))}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value || undefined) as any }))}
              >
                <option value="">All Status</option>
                {ATTENDANCE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Student ID</label>
              <input
                type="text"
                placeholder="Search by student ID..."
                value={filters.student_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
              />
            </div>
          </div>

          <DataTable
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance records found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Mark Attendance</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student ID <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="form-required">*</span></label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="form-required">*</span></label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="time"
                    value={form.check_in_time || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, check_in_time: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    rows={3}
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRecord && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="time"
                    value={form.check_in_time || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, check_in_time: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    rows={3}
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Update Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default AttendancePage;