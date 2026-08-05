import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_interviews, create_interview, update_interview, submit_interview_feedback, get_applications } from '../api-client';
import type { InterviewResponse, InterviewRequest, InterviewListParams, ApplicationResponse } from '../types';
import { INTERVIEW_STATUS_OPTIONS, INTERVIEW_TYPE_OPTIONS, RECOMMENDATION_OPTIONS } from '../types';

export default function InterviewsPage() {
  const [data, setData] = useState<InterviewResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<InterviewListParams>({
    status: (searchParams.get('status') as any) || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    advanced: false,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<InterviewResponse | null>(null);
  const [createForm, setCreateForm] = useState<InterviewRequest>({
    application_id: '',
    interview_type: 'PHONE',
    scheduled_at: '',
    duration_minutes: 60,
  });
  const [editForm, setEditForm] = useState<InterviewRequest | null>(null);
  const [feedbackForm, setFeedbackForm] = useState({
    technical_rating: 3,
    communication_rating: 3,
    problem_solving_rating: 3,
    cultural_fit_rating: 3,
    overall_rating: 3,
    recommendation: 'PASS' as typeof RECOMMENDATION_OPTIONS[number],
    comments: '',
    evidence: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadApplications();
    loadData();
  }, [filters, selectedTypes]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    selectedTypes.forEach(type => params.append('interview_type', type));
    setSearchParams(params);
  }, [filters, selectedTypes, setSearchParams]);

  const loadApplications = async () => {
    try {
      const response = await get_applications({ screening_status: 'APPROVED' });
      setApplications(response.items);
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const queryParams = { ...filters };
      const response = await get_interviews(queryParams);
      setData(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newInterview = await create_interview(createForm);
      setData([...data, newInterview]);
      setShowCreateModal(false);
      setCreateForm({
        application_id: '',
        interview_type: 'PHONE',
        scheduled_at: '',
        duration_minutes: 60,
      });
      setToast('Interview scheduled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterview || !editForm) return;
    try {
      setSubmitting(true);
      const updatedInterview = await update_interview(selectedInterview.id, editForm);
      setData(data.map(interview => interview.id === selectedInterview.id ? updatedInterview : interview));
      setShowEditModal(false);
      setSelectedInterview(null);
      setEditForm(null);
      setToast('Interview updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterview) return;
    try {
      setSubmitting(true);
      const updatedInterview = await submit_interview_feedback(selectedInterview.id, feedbackForm);
      setData(data.map(interview => interview.id === selectedInterview.id ? updatedInterview : interview));
      setShowFeedbackModal(false);
      setSelectedInterview(null);
      setFeedbackForm({
        technical_rating: 3,
        communication_rating: 3,
        problem_solving_rating: 3,
        cultural_fit_rating: 3,
        overall_rating: 3,
        recommendation: 'PASS',
        comments: '',
        evidence: '',
      });
      setToast('Feedback submitted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (interview: InterviewResponse) => {
    setSelectedInterview(interview);
    setEditForm({
      application_id: interview.application_id,
      interview_type: interview.interview_type,
      scheduled_at: interview.scheduled_at,
      duration_minutes: interview.duration_minutes,
      interviewer_id: interview.interviewer_id,
      meeting_url: interview.meeting_url,
      location: interview.location,
      notes: interview.notes,
    });
    setShowEditModal(true);
  };

  const openFeedbackModal = (interview: InterviewResponse) => {
    setSelectedInterview(interview);
    setShowFeedbackModal(true);
  };

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  const getCandidateName = (appId: string) => {
    const app = applications.find(a => a.id === appId);
    return app ? app.candidate_name : 'Unknown Candidate';
  };

  const getJobTitle = (appId: string) => {
    const app = applications.find(a => a.id === appId);
    return app ? 'Job Application' : 'Unknown Job';
  };

  const handleTypeChange = (type: string, checked: boolean) => {
    if (checked) {
      setSelectedTypes([...selectedTypes, type]);
    } else {
      setSelectedTypes(selectedTypes.filter(t => t !== type));
    }
  };

  const columns: Column<InterviewResponse>[] = [
    {
      key: 'application_id',
      header: 'Candidate',
      render: (value) => getCandidateName(String(value))
    },
    {
      key: 'application_id',
      header: 'Job Title',
      render: (value) => getJobTitle(String(value))
    },
    { key: 'interview_type', header: 'Type' },
    {
      key: 'scheduled_at',
      header: 'Scheduled',
      render: (value) => formatDateTime(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    {
      key: 'overall_rating',
      header: 'Rating',
      render: (value) => value ? String(value) : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="button button-sm" onClick={() => navigate(`/interviews/${row.id}`)}>
            View Details
          </button>
          <button className="icon-button" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          {row.status === 'COMPLETED' && !row.overall_rating && (
            <button className="button button-sm" onClick={() => openFeedbackModal(row)}>
              Submit Feedback
            </button>
          )}
        </div>
      )
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Interviews</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>
          + Schedule Interview
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => setOpenSections({...openSections, filters: !openSections.filters})}>
          <h3 className="filters-title">Filters</h3>
          <span>{openSections.filters ? '▼' : '▶'}</span>
          <button className="icon-button" onClick={loadData}>🔄</button>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="input-group">
                <label className="label">Status</label>
                <select 
                  className="select" 
                  value={filters.status || ''} 
                  onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
                >
                  <option value="">All Statuses</option>
                  {INTERVIEW_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="label">Interview Type</label>
                <div className="checkbox-group">
                  {INTERVIEW_TYPE_OPTIONS.map(type => (
                    <div key={type} className="checkbox-item">
                      <input 
                        type="checkbox" 
                        checked={selectedTypes.includes(type)}
                        onChange={(e) => handleTypeChange(type, e.target.checked)}
                      />
                      <span>{type}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => setOpenSections({...openSections, advanced: !openSections.advanced})}>
          <h3 className="filters-title">Advanced Filters</h3>
          <span>{openSections.advanced ? '▼' : '▶'}</span>
        </div>
        {openSections.advanced && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="input-group">
                <label className="label">Date From</label>
                <input 
                  className="input" 
                  type="date" 
                  value={filters.date_from || ''} 
                  onChange={(e) => setFilters({...filters, date_from: e.target.value || undefined})}
                />
              </div>
              <div className="input-group">
                <label className="label">Date To</label>
                <input 
                  className="input" 
                  type="date" 
                  value={filters.date_to || ''} 
                  onChange={(e) => setFilters({...filters, date_to: e.target.value || undefined})}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div>Loading interviews...</div>
          ) : error ? (
            <div className="toast toast-error">Error: {error}</div>
          ) : (
            <DataTable data={data} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Schedule Interview</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Application *</label>
                  <select 
                    className="select" 
                    required 
                    value={createForm.application_id} 
                    onChange={(e) => setCreateForm({...createForm, application_id: e.target.value})}
                  >
                    <option value="">Select Application</option>
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>{app.candidate_name} - {app.candidate_email}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Interview Type *</label>
                  <select 
                    className="select" 
                    required 
                    value={createForm.interview_type} 
                    onChange={(e) => setCreateForm({...createForm, interview_type: e.target.value as any})}
                  >
                    {INTERVIEW_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Scheduled At *</label>
                  <input 
                    className="input" 
                    type="datetime-local" 
                    required 
                    value={createForm.scheduled_at} 
                    onChange={(e) => setCreateForm({...createForm, scheduled_at: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Duration (minutes) *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="15" 
                    max="480" 
                    required 
                    value={createForm.duration_minutes} 
                    onChange={(e) => setCreateForm({...createForm, duration_minutes: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Meeting URL</label>
                  <input 
                    className="input" 
                    type="url" 
                    value={createForm.meeting_url || ''} 
                    onChange={(e) => setCreateForm({...createForm, meeting_url: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Location</label>
                  <input 
                    className="input" 
                    type="text" 
                    value={createForm.location || ''} 
                    onChange={(e) => setCreateForm({...createForm, location: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Notes</label>
                  <textarea 
                    className="textarea" 
                    value={createForm.notes || ''} 
                    onChange={(e) => setCreateForm({...createForm, notes: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Scheduling...' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Interview</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Application *</label>
                  <select 
                    className="select" 
                    required 
                    value={editForm.application_id} 
                    onChange={(e) => setEditForm({...editForm, application_id: e.target.value})}
                  >
                    {applications.map(app => (
                      <option key={app.id} value={app.id}>{app.candidate_name} - {app.candidate_email}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Interview Type *</label>
                  <select 
                    className="select" 
                    required 
                    value={editForm.interview_type} 
                    onChange={(e) => setEditForm({...editForm, interview_type: e.target.value as any})}
                  >
                    {INTERVIEW_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Scheduled At *</label>
                  <input 
                    className="input" 
                    type="datetime-local" 
                    required 
                    value={editForm.scheduled_at} 
                    onChange={(e) => setEditForm({...editForm, scheduled_at: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Duration (minutes) *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="15" 
                    max="480" 
                    required 
                    value={editForm.duration_minutes} 
                    onChange={(e) => setEditForm({...editForm, duration_minutes: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Meeting URL</label>
                  <input 
                    className="input" 
                    type="url" 
                    value={editForm.meeting_url || ''} 
                    onChange={(e) => setEditForm({...editForm, meeting_url: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Location</label>
                  <input 
                    className="input" 
                    type="text" 
                    value={editForm.location || ''} 
                    onChange={(e) => setEditForm({...editForm, location: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Notes</label>
                  <textarea 
                    className="textarea" 
                    value={editForm.notes || ''} 
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFeedbackModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Submit Interview Feedback</h2>
              <button className="modal-close" onClick={() => setShowFeedbackModal(false)}>✕</button>
            </div>
            <form onSubmit={handleFeedbackSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Technical Rating (1-5)</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="5" 
                    value={feedbackForm.technical_rating} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, technical_rating: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Communication Rating (1-5)</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="5" 
                    value={feedbackForm.communication_rating} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, communication_rating: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Problem Solving Rating (1-5)</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="5" 
                    value={feedbackForm.problem_solving_rating} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, problem_solving_rating: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Cultural Fit Rating (1-5)</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="5" 
                    value={feedbackForm.cultural_fit_rating} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, cultural_fit_rating: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Overall Rating (1-5) *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="5" 
                    required 
                    value={feedbackForm.overall_rating} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, overall_rating: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Recommendation *</label>
                  <select 
                    className="select" 
                    required 
                    value={feedbackForm.recommendation} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, recommendation: e.target.value as any})}
                  >
                    {RECOMMENDATION_OPTIONS.map(rec => (
                      <option key={rec} value={rec}>{rec}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Comments *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={feedbackForm.comments} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, comments: e.target.value})} 
                    placeholder="Add your feedback comments..."
                  />
                </div>
                <div className="input-group">
                  <label className="label">Evidence</label>
                  <textarea 
                    className="textarea" 
                    value={feedbackForm.evidence} 
                    onChange={(e) => setFeedbackForm({...feedbackForm, evidence: e.target.value})} 
                    placeholder="Supporting evidence for your assessment..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowFeedbackModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}