import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_students, create_student, update_student, delete_student, export_students, import_students } from '../api-client';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pages, setPages] = useState(0);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    student_id: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    status: 'active',
    program: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: ''
  });
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const result = await list_students({ ...filters, page, page_size: pageSize });
      setStudents(result.items);
      setTotal(result.total);
      setPages(result.pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await create_student(createForm);
      setShowCreateModal(false);
      setCreateForm({
        student_id: '',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        status: 'active',
        program: '',
        address: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        emergency_contact_relationship: ''
      });
      setToast('Student created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);
    try {
      await update_student(selectedStudent.id, editForm);
      setShowEditModal(false);
      setSelectedStudent(null);
      setToast('Student updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    setLoading(true);
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleExport = async (format: string) => {
    try {
      const blob = await export_students(format, filters.status);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export started');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setLoading(true);
    try {
      const result = await import_students(importFile);
      setShowImportModal(false);
      setImportFile(null);
      setToast(`Imported ${result.imported} students, ${result.failed} failed`);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setSelectedStudent(student);
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      status: student.status,
      program: student.program,
      address: student.address,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship
    });
    setShowEditModal(true);
  };
  const getAttendanceRateClass = (rate: number) => {
    if (rate > 85) return 'attendance-rate-high';
    if (rate >= 75) return 'attendance-rate-medium';
    return 'attendance-rate-low';
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'program',
      header: 'Program',
      render: (val) => val || '—'
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    {
      key: 'attendance_rate',
      header: 'Attendance',
      render: (val) => (
        <span className={`attendance-rate ${getAttendanceRateClass(Number(val))}`}>
          {Number(val).toFixed(2)}%
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-button" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-button icon-button-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <div className="button-group">
          <button className="button button-secondary" onClick={() => setShowImportModal(true)}>Import</button>
          <button className="button button-secondary" onClick={() => handleExport('csv')}>Export CSV</button>
          <button className="button button-primary" onClick={() => setShowCreateModal(true)}>+ Add Student</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="form-field">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Name, ID, or email"
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Status</label>
          <select className="form-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Program</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by program"
            onChange={(e) => handleFilterChange('program', e.target.value)}
          />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <DataTable
          data={students}
          columns={columns}
          page={page}
          pageSize={pageSize}
          total={total}
          pages={pages}
          onPageChange={setPage}
        />
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Student</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Student ID *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.student_id}
                      onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as StudentCreateRequest['status'] })}
                      required
                    >
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.date_of_birth}
                      onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Program</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.program}
                      onChange={(e) => setCreateForm({ ...createForm, program: e.target.value })}
                    />
                  </div>
                  <div className="form-field form-grid-full">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.address}
                      onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact_name}
                      onChange={(e) => setCreateForm({ ...createForm, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact_phone}
                      onChange={(e) => setCreateForm({ ...createForm, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field form-grid-full">
                    <label className="form-label">Emergency Contact Relationship</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact_relationship}
                      onChange={(e) => setCreateForm({ ...createForm, emergency_contact_relationship: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentUpdateRequest['status'] })}
                      required
                    >
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Program</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.program || ''}
                      onChange={(e) => setEditForm({ ...editForm, program: e.target.value })}
                    />
                  </div>
                  <div className="form-field form-grid-full">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.address || ''}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, emergency_contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact_phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field form-grid-full">
                    <label className="form-label">Emergency Contact Relationship</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact_relationship || ''}
                      onChange={(e) => setEditForm({ ...editForm, emergency_contact_relationship: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Import Students</h2>
              <button className="modal-close" onClick={() => setShowImportModal(false)}>×</button>
            </div>
            <form onSubmit={handleImport}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Select CSV or XLSX File</label>
                  <input
                    type="file"
                    className="form-input"
                    accept=".csv,.xlsx"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowImportModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading || !importFile}>Import</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}