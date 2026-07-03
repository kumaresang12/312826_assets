import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_interviews, create_interview, update_interview, delete_interview, get_applications, get_students, get_companies } from '../api-client';
import { INTERVIEW_STATUS_OPTIONS, INTERVIEW_TYPE_OPTIONS } from '../types';
import type { InterviewResponse, InterviewRequest, InterviewListParams, InterviewStatus, InterviewType, ApplicationResponse, StudentResponse, CompanyResponse } from '../types';

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<InterviewResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<InterviewListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingInterview, setEditingInterview] = useState<InterviewResponse | null>(null);
  const [formData, setFormData] = useState<InterviewRequest>({
    application_id: '',
    scheduled_at: '',
    duration_minutes: 60,
    interview_type: 'video',
    location: null,
    meeting_link: null,
    interviewer_name: null,
    interviewer_email: null,
    notes: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadInterviews = async (params: InterviewListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_interviews(params);
      setInterviews(response.interviews);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const [applicationsRes, studentsRes, companiesRes] = await Promise.all([
        get_applications(),
        get_students(),
        get_companies(),
      ]);
      setApplications(applicationsRes.applications);
      setStudents(studentsRes.students);
      setCompanies(companiesRes.companies);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  useEffect(() => {
    loadInterviews(filters);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof InterviewListParams, value: string | InterviewStatus) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingInterview) {
        const updated = await update_interview(editingInterview.id, formData);
        setInterviews(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Interview updated successfully');
        setEditingInterview(null);
      } else {
        const created = await create_interview(formData);
        setInterviews(prev => [...prev, created]);
        setToast('Interview scheduled successfully');
        setShowCreateModal(false);
      }
      setFormData({
        application_id: '',
        scheduled_at: '',
        duration_minutes: 60,
        interview_type: 'video',
        location: null,
        meeting_link: null,
        interviewer_name: null,
        interviewer_email: null,
        notes: null,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (interview: InterviewResponse) => {
    setFormData({
      application_id: interview.application_id,
      scheduled_at: interview.scheduled_at,
      duration_minutes: interview.duration_minutes,
      interview_type: interview.interview_type,
      location: interview.location,
      meeting_link: interview.meeting_link,
      interviewer_name: interview.interviewer_name,
      interviewer_email: interview.interviewer_email,
      notes: interview.notes,
    });
    setEditingInterview(interview);
  };

  const handleDelete = async (interview: InterviewResponse) => {
    if (!window.confirm('Are you sure you want to cancel this interview?')) return;
    try {
      await delete_interview(interview.id);
      setInterviews(prev => prev.filter(i => i.id !== interview.id));
      setToast('Interview cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingInterview(null);
    setFormData({
      application_id: '',
      scheduled_at: '',
      duration_minutes: 60,
      interview_type: 'video',
      location: null,
      meeting_link: null,
      interviewer_name: null,
      interviewer_email: null,
      notes: null,
    });
  };

  const columns: Column<InterviewResponse>[] = [
    {
      key: 'student_name',
      header: 'Student',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="avatar">
            {row.student_name.charAt(0)}
          </div>
          {row.student_name}
        </div>
      )
    },
    { key: 'job_title', header: 'Job Title' },
    { key: 'company_name', header: 'Company' },
    {
      key: 'interview_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'scheduled_at',
      header: 'Scheduled',
      render: (value) => {
        const date = new Date(String(value));
        return (
          <div>
            <div>{date.toLocaleDateString()}</div>
            <div className="text-sm text-gray-500">{date.toLocaleTimeString()}</div>
          </div>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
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
          <button
            className="btn btn-sm btn-danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row);
            }}
          >
            Cancel
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Interviews</h1>
        <p className="page-subtitle">Schedule and manage interview appointments</p>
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
            <label className="form-label">Application</label>
            <select
              className="form-select"
              value={filters.application_id || ''}
              onChange={(e) => handleFilterChange('application_id', e.target.value)}
            >
              <option value="">All Applications</option>
              {applications.map(app => (
                <option key={app.id} value={app.id}>
                  {app.student_name} - {app.job_title}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Student</label>
            <select
              className="form-select"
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
          </div>
          <div className="form-group">
            <label className="form-label">Company</label>
            <select
              className="form-select"
              value={filters.company_id || ''}
              onChange={(e) => handleFilterChange('company_id', e.target.value)}
            >
              <option value="">All Companies</option>
              {companies.map(company => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value as InterviewStatus)}
            >
              <option value="">All Statuses</option>
              {INTERVIEW_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from || ''}
              onChange={(e) => handleFilterChange('date_from', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to || ''}
              onChange={(e) => handleFilterChange('date_to', e.target.value)}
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
            + Schedule Interview
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadInterviews(filters)}
            disabled={loading}
          >
            {loading ? <div className="loading-spinner"></div> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={interviews}
          columns={columns}
          loading={loading}
          emptyMessage="No interviews found"
        />
      </div>

      {(showCreateModal || editingInterview) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingInterview ? 'Edit Interview' : 'Schedule Interview'}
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
                    <label className="form-label">Application *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.application_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, application_id: e.target.value }))}
                    >
                      <option value="">Select Application</option>
                      {applications.map(app => (
                        <option key={app.id} value={app.id}>
                          {app.student_name} - {app.job_title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interview Type *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.interview_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, interview_type: e.target.value as InterviewType }))}
                    >
                      {INTERVIEW_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Date & Time *</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      required
                      value={formData.scheduled_at}
                      onChange={(e) => setFormData(prev => ({ ...prev, scheduled_at: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (minutes) *</label>
                    <input
                      type="number"
                      min="15"
                      max="480"
                      className="form-input"
                      required
                      value={formData.duration_minutes}
                      onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.location || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Meeting Link</label>
                    <input
                      type="url"
                      className="form-input"
                      value={formData.meeting_link || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, meeting_link: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interviewer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.interviewer_name || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, interviewer_name: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interviewer Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={formData.interviewer_email || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, interviewer_email: e.target.value || null }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value || null }))}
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
                  {submitting ? <div className="loading-spinner"></div> : (editingInterview ? 'Update Interview' : 'Schedule Interview')}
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