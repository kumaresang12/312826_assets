import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_students, create_student, update_student } from '../api-client';
import type { StudentResponse, StudentRequest, StudentListParams } from '../types';

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [formData, setFormData] = useState<StudentRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    university: '',
    major: '',
    graduation_year: new Date().getFullYear(),
    gpa: null,
    skills: [],
    bio: null,
    resume_url: null,
    portfolio_url: null,
    linkedin_url: null,
    github_url: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_students(params);
      setStudents(response.students);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof StudentListParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, formData);
        setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Student updated successfully');
        setEditingStudent(null);
      } else {
        const created = await create_student(formData);
        setStudents(prev => [...prev, created]);
        setToast('Student created successfully');
        setShowCreateModal(false);
      }
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        university: '',
        major: '',
        graduation_year: new Date().getFullYear(),
        gpa: null,
        skills: [],
        bio: null,
        resume_url: null,
        portfolio_url: null,
        linkedin_url: null,
        github_url: null,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (student: StudentResponse) => {
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      university: student.university,
      major: student.major,
      graduation_year: student.graduation_year,
      gpa: student.gpa,
      skills: student.skills,
      bio: student.bio,
      resume_url: student.resume_url,
      portfolio_url: student.portfolio_url,
      linkedin_url: student.linkedin_url,
      github_url: student.github_url,
    });
    setEditingStudent(student);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingStudent(null);
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      university: '',
      major: '',
      graduation_year: new Date().getFullYear(),
      gpa: null,
      skills: [],
      bio: null,
      resume_url: null,
      portfolio_url: null,
      linkedin_url: null,
      github_url: null,
    });
  };

  const columns: Column<StudentResponse>[] = [
    {
      key: 'first_name',
      header: 'First Name',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="avatar">
            {row.first_name.charAt(0)}{row.last_name.charAt(0)}
          </div>
          {row.first_name}
        </div>
      )
    },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'university', header: 'University' },
    { key: 'major', header: 'Major' },
    { key: 'graduation_year', header: 'Graduation Year' },
    {
      key: 'gpa',
      header: 'GPA',
      render: (value) => value ? Number(value).toFixed(2) : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            Edit
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student profiles and information</p>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="card filters-card">
        <div className="filters-header">
          <h3 className="filters-title">Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search students..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Graduation Year</label>
            <select
              className="form-select"
              value={filters.graduation_year || ''}
              onChange={(e) => handleFilterChange('graduation_year', Number(e.target.value))}
            >
              <option value="">All Years</option>
              {Array.from({ length: 11 }, (_, i) => 2020 + i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Major</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by major..."
              value={filters.major || ''}
              onChange={(e) => handleFilterChange('major', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Student
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadStudents(filters)}
            disabled={loading}
          >
            {loading ? <div className="loading-spinner"></div> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found"
        />
      </div>

      {(showCreateModal || editingStudent) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">University *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.university}
                      onChange={(e) => setFormData(prev => ({ ...prev, university: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Major *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.major}
                      onChange={(e) => setFormData(prev => ({ ...prev, major: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Graduation Year *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.graduation_year}
                      onChange={(e) => setFormData(prev => ({ ...prev, graduation_year: Number(e.target.value) }))}
                    >
                      {Array.from({ length: 11 }, (_, i) => 2020 + i).map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">GPA</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="4"
                      className="form-input"
                      value={formData.gpa || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, gpa: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Comma-separated skills"
                    value={formData.skills.join(', ')}
                    onChange={(e) => setFormData(prev => ({ ...prev, skills: e.target.value.split(',').map(s => s.trim()).filter(s => s) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bio</label>
                  <textarea
                    className="form-textarea"
                    value={formData.bio || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? <div className="loading-spinner"></div> : (editingStudent ? 'Update' : 'Create')}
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