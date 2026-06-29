import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class_roster, get_class, create_student, update_student, delete_student } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { StudentResponse, RosterParams, StudentCreateRequest, StudentUpdateRequest, ClassResponse } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function RosterPage() {
  const { id: classId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classInfo, setClassInfo] = useState<ClassResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RosterParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    student_number: '',
    first_name: '',
    last_name: '',
    grade: '',
    section: '',
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'active'
  });
  const [updateForm, setUpdateForm] = useState<StudentUpdateRequest>({});

  const loadRoster = async (params: RosterParams = {}) => {
    if (!classId) return;
    try {
      setLoading(true);
      const [rosterResponse, classResponse] = await Promise.all([
        get_class_roster(classId, params),
        get_class(classId)
      ]);
      setStudents(rosterResponse.items);
      setClassInfo(classResponse);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster(filters);
  }, [classId, filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_student(createForm);
      setToast('Student added successfully');
      setShowCreateModal(false);
      setCreateForm({
        student_number: '',
        first_name: '',
        last_name: '',
        grade: '',
        section: '',
        enrollment_date: new Date().toISOString().split('T')[0],
        status: 'active'
      });
      loadRoster(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent) return;
    try {
      await update_student(editStudent.id, updateForm);
      setToast('Student updated successfully');
      setShowEditModal(false);
      setEditStudent(null);
      setUpdateForm({});
      loadRoster(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!window.confirm('Are you sure you want to remove this student?')) return;
    try {
      await delete_student(studentId);
      setToast('Student removed successfully');
      loadRoster(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (student: StudentResponse) => {
    setEditStudent(student);
    setUpdateForm({
      first_name: student.first_name,
      last_name: student.last_name,
      grade: student.grade,
      section: student.section,
      status: student.status
    });
    setShowEditModal(true);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'section', header: 'Section' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'enrollment_date',
      header: 'Enrolled',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            className="icon-button"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="icon-button"
            onClick={() => handleDeleteStudent(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="page-title">
          {classInfo ? `${classInfo.name} - Roster` : 'Class Roster'}
        </h1>
        <p className="page-subtitle">
          {classInfo && `${classInfo.grade} - ${classInfo.section} • ${classInfo.subject}`}
        </p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search students..."
            onChange={(e) => {
              const search = e.target.value;
              setFilters(prev => ({ ...prev, search }));
            }}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            onChange={(e) => {
              const status = e.target.value as any;
              setFilters(prev => ({ ...prev, status: status || undefined }));
            }}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Student
          </button>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          Error: {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students enrolled in this class"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add Student</h3>
            </div>
            <form onSubmit={handleCreateStudent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.student_number}
                    onChange={(e) => setCreateForm({ ...createForm, student_number: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Grade *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.grade}
                      onChange={(e) => setCreateForm({ ...createForm, grade: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Section *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.section}
                      onChange={(e) => setCreateForm({ ...createForm, section: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Enrollment Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.enrollment_date}
                      onChange={(e) => setCreateForm({ ...createForm, enrollment_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={createForm.status}
                      onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                    >
                      {STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editStudent && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
            </div>
            <form onSubmit={handleEditStudent}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updateForm.first_name || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updateForm.last_name || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, last_name: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updateForm.grade || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, grade: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Section</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updateForm.section || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, section: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={updateForm.status || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}