import { useState, useEffect } from 'react';
import { get_enrollments, create_enrollment, update_enrollment, get_employees, get_courses, batch_enroll } from '../api-client';
import { DataTable, type Column } from '../components/DataTable';
import type { 
  EnrollmentResponse, EnrollmentRequest, EnrollmentUpdateRequest, EnrollmentListParams, 
  CompletionStatus, EmployeeResponse, CourseResponse 
} from '../types';
import { COMPLETION_STATUS_OPTIONS } from '../types';

export function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentResponse | null>(null);
  const [formData, setFormData] = useState<EnrollmentRequest>({
    employee_id: '',
    course_id: '',
    assigned_date: new Date().toISOString().split('T')[0],
    due_date: '',
  });
  const [editFormData, setEditFormData] = useState<EnrollmentUpdateRequest>({});
  const [batchData, setBatchData] = useState<EnrollmentRequest[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const loadEnrollments = async () => {
    setLoading(true);
    try {
      const data = await get_enrollments(filters);
      setEnrollments(data.enrollments);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const data = await get_employees({ page_size: 1000 });
      setEmployees(data.employees);
    } catch (e) {
      console.error('Failed to load employees:', e);
    }
  };

  const loadCourses = async () => {
    try {
      const data = await get_courses({ page_size: 1000 });
      setCourses(data.courses);
    } catch (e) {
      console.error('Failed to load courses:', e);
    }
  };

  useEffect(() => {
    loadEnrollments();
  }, [filters]);

  useEffect(() => {
    loadEmployees();
    loadCourses();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof EnrollmentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_enrollment(formData);
      setEnrollments(prev => [created, ...prev]);
      setShowCreateModal(false);
      setFormData({
        employee_id: '',
        course_id: '',
        assigned_date: new Date().toISOString().split('T')[0],
        due_date: '',
      });
      setToast('Enrollment created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnrollment) return;
    try {
      const updated = await update_enrollment(editingEnrollment.id, editFormData);
      setEnrollments(prev => prev.map(enrollment => enrollment.id === updated.id ? updated : enrollment));
      setShowEditModal(false);
      setEditingEnrollment(null);
      setToast('Enrollment updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleBatchEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (batchData.length === 0) return;
    try {
      const result = await batch_enroll(batchData);
      setShowBatchModal(false);
      setBatchData([]);
      loadEnrollments();
      setToast(`Batch enrollment completed: ${result.successful} successful, ${result.failed} failed`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const addBatchItem = () => {
    setBatchData(prev => [...prev, {
      employee_id: '',
      course_id: '',
      assigned_date: new Date().toISOString().split('T')[0],
      due_date: '',
    }]);
  };

  const removeBatchItem = (index: number) => {
    setBatchData(prev => prev.filter((_, i) => i !== index));
  };

  const updateBatchItem = (index: number, field: keyof EnrollmentRequest, value: string) => {
    setBatchData(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const openEditModal = (enrollment: EnrollmentResponse) => {
    setEditingEnrollment(enrollment);
    setEditFormData({
      completion_status: enrollment.completion_status !== 'overdue' ? enrollment.completion_status : 'not_started',
      completion_date: enrollment.completion_date,
      score: enrollment.score,
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: CompletionStatus) => {
    const classes = {
      not_started: 'badge-secondary',
      in_progress: 'badge-primary',
      completed: 'badge-success',
      overdue: 'badge-danger',
    };
    return <span className={`badge ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const columns: Column<EnrollmentResponse>[] = [
    { key: 'id', header: 'ID', render: (value) => String(value).slice(0, 8) },
    { key: 'employee_name', header: 'Employee' },
    { key: 'course_name', header: 'Course' },
    { key: 'assigned_date', header: 'Assigned' },
    { key: 'due_date', header: 'Due Date' },
    { key: 'completion_status', header: 'Status', render: (value) => getStatusBadge(value as CompletionStatus) },
    {
      key: 'days_overdue',
      header: 'Days Overdue',
      render: (value) => value ? <span className="overdue-text">{value}</span> : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <div className="action-buttons">
          <button onClick={() => setShowBatchModal(true)} className="btn btn-secondary">
            Batch Enroll
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + Add Enrollment
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Employee</label>
          <select
            className="form-control"
            value={filters.employee_id || ''}
            onChange={(e) => handleFilterChange('employee_id', e.target.value)}
          >
            <option value="">All employees</option>
            {employees.map(employee => (
              <option key={employee.id} value={employee.id}>
                {employee.first_name} {employee.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Course</label>
          <select
            className="form-control"
            value={filters.course_id || ''}
            onChange={(e) => handleFilterChange('course_id', e.target.value)}
          >
            <option value="">All courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Completion Status</label>
          <select
            className="form-control"
            value={filters.completion_status || ''}
            onChange={(e) => handleFilterChange('completion_status', e.target.value)}
          >
            <option value="">All statuses</option>
            {COMPLETION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={enrollments} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Enrollment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Employee *</label>
                    <select
                      className="form-control"
                      required
                      value={formData.employee_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, employee_id: e.target.value }))}
                    >
                      <option value="">Select employee</option>
                      {employees.map(employee => (
                        <option key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Course *</label>
                    <select
                      className="form-control"
                      required
                      value={formData.course_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, course_id: e.target.value }))}
                    >
                      <option value="">Select course</option>
                      {courses.map(course => (
                        <option key={course.id} value={course.id}>
                          {course.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={formData.assigned_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, assigned_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={formData.due_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingEnrollment && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Enrollment</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Completion Status</label>
                    <select
                      className="form-control"
                      value={editFormData.completion_status || ''}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, completion_status: e.target.value as CompletionStatus }))}
                    >
                      <option value="">Select status</option>
                      {['not_started', 'in_progress', 'completed'].map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Score</label>
                    <input
                      type="number"
                      className="form-control"
                      min={0}
                      max={100}
                      value={editFormData.score || ''}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, score: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Completion Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={editFormData.completion_date || ''}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, completion_date: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBatchModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Batch Enrollment</h3>
              <button className="modal-close" onClick={() => setShowBatchModal(false)}>×</button>
            </div>
            <form onSubmit={handleBatchEnroll}>
              <div className="modal-body">
                <button type="button" className="btn btn-secondary" onClick={addBatchItem}>
                  + Add Enrollment
                </button>
                {batchData.map((item, index) => (
                  <div key={index} className="form-grid" style={{ marginTop: '1rem', padding: '1rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--border-radius)' }}>
                    <div className="form-group">
                      <label className="form-label">Employee *</label>
                      <select
                        className="form-control"
                        required
                        value={item.employee_id}
                        onChange={(e) => updateBatchItem(index, 'employee_id', e.target.value)}
                      >
                        <option value="">Select employee</option>
                        {employees.map(employee => (
                          <option key={employee.id} value={employee.id}>
                            {employee.first_name} {employee.last_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Course *</label>
                      <select
                        className="form-control"
                        required
                        value={item.course_id}
                        onChange={(e) => updateBatchItem(index, 'course_id', e.target.value)}
                      >
                        <option value="">Select course</option>
                        {courses.map(course => (
                          <option key={course.id} value={course.id}>
                            {course.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Assigned Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={item.assigned_date}
                        onChange={(e) => updateBatchItem(index, 'assigned_date', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Due Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        required
                        value={item.due_date}
                        onChange={(e) => updateBatchItem(index, 'due_date', e.target.value)}
                      />
                    </div>
                    <div className="form-group form-grid-full">
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => removeBatchItem(index)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBatchModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={batchData.length === 0}>
                  Batch Enroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}