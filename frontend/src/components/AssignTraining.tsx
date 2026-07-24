import { useState, useEffect } from 'react';
import { Search, X, Users, Calendar, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import {
  getEmployees,
  getDepartments,
  getCourses,
  createAssignment,
  getAssignments,
  revokeAssignment,
} from '../api-client';
import type { 
  Employee, 
  Department, 
  CourseSummary, 
  Assignment,
  AssignmentCreate,
  PaginationMeta,
} from '../types';

export default function AssignTraining() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());
  const [selectedCourse, setSelectedCourse] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [assignmentPage, setAssignmentPage] = useState(1);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [empData, deptData, coursesRes, assignmentsRes] = await Promise.all([
          getEmployees(),
          getDepartments(),
          getCourses({ per_page: 100 }),
          getAssignments({ page: 1, per_page: 10 }),
        ]);
        setEmployees(empData);
        setDepartments(deptData);
        setCourses(coursesRes.data);
        setAssignments(assignmentsRes.data);
        setPagination(assignmentsRes.meta || null);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getEmployees(
          employeeSearch || undefined,
          departmentFilter || undefined
        );
        setEmployees(data);
      } catch (error) {
        console.error('Failed to fetch employees:', error);
      }
    };
    fetchEmployees();
  }, [employeeSearch, departmentFilter]);

  const fetchAssignments = async (page: number) => {
    try {
      const response = await getAssignments({ page, per_page: 10 });
      setAssignments(response.data);
      setPagination(response.meta || null);
      setAssignmentPage(page);
    } catch (error) {
      console.error('Failed to fetch assignments:', error);
    }
  };

  const toggleEmployee = (empId: string) => {
    setSelectedEmployees(prev => {
      const newSet = new Set(prev);
      if (newSet.has(empId)) {
        newSet.delete(empId);
      } else {
        newSet.add(empId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    if (selectedEmployees.size === employees.length) {
      setSelectedEmployees(new Set());
    } else {
      setSelectedEmployees(new Set(employees.map(e => e.id)));
    }
  };

  const handleSubmit = async () => {
    if (selectedEmployees.size === 0 || !selectedCourse || !dueDate) return;
    
    setSubmitting(true);
    try {
      const data: AssignmentCreate = {
        employee_ids: Array.from(selectedEmployees),
        course_id: selectedCourse,
        due_date: dueDate,
        note: note || undefined,
      };
      const result = await createAssignment(data);
      
      setSuccessMessage(`Successfully assigned training to ${result.created_count} employee(s)`);
      setSelectedEmployees(new Set());
      setSelectedCourse('');
      setDueDate('');
      setNote('');
      setShowPreview(false);
      
      // Refresh assignments
      fetchAssignments(1);
      
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      console.error('Failed to create assignment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (assignmentId: string) => {
    if (!window.confirm('Are you sure you want to revoke this assignment?')) return;
    
    try {
      await revokeAssignment(assignmentId);
      setAssignments(prev => prev.filter(a => a.id !== assignmentId));
    } catch (error) {
      console.error('Failed to revoke assignment:', error);
    }
  };

  const selectedEmployeesList = employees.filter(e => selectedEmployees.has(e.id));
  const selectedCourseData = courses.find(c => c.id === selectedCourse);

  const minDate = new Date().toISOString().split('T')[0];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span className="loading-text">Loading...</span>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Assign Training</h1>
        <p className="page-subtitle">Assign courses to employees and set due dates</p>
      </div>

      {successMessage && (
        <div style={{
          padding: '16px',
          background: 'var(--color-success-50)',
          border: '1px solid var(--color-success-200)',
          borderRadius: '8px',
          color: 'var(--color-success-700)',
          marginBottom: '24px',
        }}>
          {successMessage}
        </div>
      )}

      <div className="assign-grid">
        {/* Employee Selection */}
        <div className="employee-selection">
          <div className="selection-header">
            <h3>Select Employees</h3>
            <div className="selection-filters">
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search employees..."
                  value={employeeSearch}
                  onChange={(e) => setEmployeeSearch(e.target.value)}
                  style={{ width: '100%', paddingLeft: '36px' }}
                  className="form-input"
                />
              </div>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="form-input form-select"
                style={{ width: '150px' }}
              >
                <option value="">All Depts</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="selection-list">
            {employees.map(emp => (
              <label key={emp.id} className={`employee-item ${selectedEmployees.has(emp.id) ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={selectedEmployees.has(emp.id)}
                  onChange={() => toggleEmployee(emp.id)}
                />
                <div className="employee-info">
                  <div className="employee-name">{emp.full_name}</div>
                  <div className="employee-details">{emp.email} · {emp.department_name}</div>
                </div>
              </label>
            ))}
            {employees.length === 0 && (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No employees found
              </div>
            )}
          </div>

          <div className="selection-footer">
            <span className="selected-count">{selectedEmployees.size} selected</span>
            <button className="btn btn-sm btn-outline" onClick={selectAll}>
              {selectedEmployees.size === employees.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
        </div>

        {/* Assignment Form */}
        <div className="assignment-form">
          <h3 style={{ marginBottom: '24px' }}>Assignment Details</h3>

          {selectedEmployeesList.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Selected Employees</label>
              <div className="selected-tags">
                {selectedEmployeesList.map(emp => (
                  <span key={emp.id} className="selected-tag">
                    {emp.full_name}
                    <button onClick={() => toggleEmployee(emp.id)}>
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Course *</label>
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="form-input form-select"
            >
              <option value="">Select a course</option>
              {courses.filter(c => c.status === 'active').map(course => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.category_name})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Due Date *</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={minDate}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Note (optional)</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note for the assigned employees..."
              maxLength={500}
              rows={3}
              className="form-input"
              style={{ resize: 'vertical' }}
            />
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              {note.length}/500 characters
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '16px' }}
            onClick={() => setShowPreview(true)}
            disabled={selectedEmployees.size === 0 || !selectedCourse || !dueDate}
          >
            Preview Assignment
          </button>
        </div>
      </div>

      {/* Existing Assignments Table */}
      <div style={{ marginTop: '48px' }}>
        <h2 style={{ marginBottom: '24px' }}>Existing Assignments</h2>
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Course</th>
                  <th>Assigned By</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(assignment => (
                  <tr key={assignment.id}>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500 }}>{assignment.user_name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{assignment.department_name}</div>
                      </div>
                    </td>
                    <td>{assignment.course_title}</td>
                    <td>{assignment.assigned_by_name}</td>
                    <td>{new Date(assignment.due_date).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${
                        assignment.status === 'completed' ? 'badge-success' :
                        assignment.status === 'overdue' ? 'badge-error' :
                        assignment.status === 'in_progress' ? 'badge-primary' :
                        'badge-warning'
                      }`}>
                        {assignment.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => handleRevoke(assignment.id)}
                        title="Revoke assignment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {assignments.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                      No assignments yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pagination && pagination.total_pages > 1 && (
            <div className="pagination" style={{ padding: '16px' }}>
              <span className="pagination-info">
                Showing {(assignmentPage - 1) * 10 + 1}-{Math.min(assignmentPage * 10, pagination.total)} of {pagination.total}
              </span>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={assignmentPage === 1}
                  onClick={() => fetchAssignments(assignmentPage - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  className="pagination-btn"
                  disabled={assignmentPage === pagination.total_pages}
                  onClick={() => fetchAssignments(assignmentPage + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="modal-overlay" onClick={() => setShowPreview(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Confirm Assignment</h3>
              <button className="modal-close" onClick={() => setShowPreview(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  <Users size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  Assigning to {selectedEmployeesList.length} employee(s)
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {selectedEmployeesList.map(emp => (
                    <span key={emp.id} className="badge badge-gray">{emp.full_name}</span>
                  ))}
                </div>
              </div>

              {selectedCourseData && (
                <div style={{ marginBottom: '24px' }}>
                  <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Course</h4>
                  <div style={{ fontWeight: 500 }}>{selectedCourseData.title}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    {selectedCourseData.category_name} · {selectedCourseData.instructor_name}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  <Calendar size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  Due Date
                </h4>
                <div style={{ fontWeight: 500 }}>{new Date(dueDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
              </div>

              {note && (
                <div>
                  <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Note</h4>
                  <div style={{ color: 'var(--text-secondary)' }}>{note}</div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowPreview(false)}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
