import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_interviews, create_interview, update_interview } from '../api-client';
import type { InterviewResponse, InterviewRequest, InterviewListParams } from '../types';
import { INTERVIEW_STATUS_OPTIONS, INTERVIEW_TYPE_OPTIONS } from '../types';

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<InterviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InterviewListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingInterview, setEditingInterview] = useState<InterviewResponse | null>(null);
  const [form, setForm] = useState<InterviewRequest>({
    candidate_id: '',
    interviewer_name: '',
    scheduled_at: '',
    interview_type: 'phone_screen',
    status: 'scheduled',
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadInterviews();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadInterviews = async () => {
    try {
      setLoading(true);
      const response = await get_interviews(filters);
      setInterviews(response.interviews);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInterview = async () => {
    try {
      const newInterview = await create_interview(form);
      setInterviews(prev => [newInterview, ...prev]);
      setShowModal(false);
      resetForm();
      setToast('Interview scheduled successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditInterview = async () => {
    if (!editingInterview) return;
    try {
      const updated = await update_interview(editingInterview.id, form);
      setInterviews(prev => prev.map(i => i.id === updated.id ? updated : i));
      setShowModal(false);
      setEditingInterview(null);
      resetForm();
      setToast('Interview updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      candidate_id: '',
      interviewer_name: '',
      scheduled_at: '',
      interview_type: 'phone_screen',
      status: 'scheduled',
    });
  };

  const openEditModal = (interview: InterviewResponse) => {
    setEditingInterview(interview);
    setForm({
      candidate_id: interview.candidate_id,
      interviewer_name: interview.interviewer_name,
      interviewer_email: interview.interviewer_email,
      scheduled_at: interview.scheduled_at,
      interview_type: interview.interview_type,
      status: interview.status || 'scheduled',
      meeting_link: interview.meeting_link,
      feedback: interview.feedback,
      score: interview.score,
      recommendation: interview.recommendation,
    });
    setShowModal(true);
  };

  const getScoreClass = (score: number | undefined) => {
    if (!score) return '';
    if (score <= 2) return 'score-low';
    if (score === 3) return 'score-medium';
    return 'score-high';
  };

  const columns: Column<InterviewResponse>[] = [
    { key: 'candidate_id', header: 'Candidate ID' },
    { key: 'interviewer_name', header: 'Interviewer' },
    {
      key: 'scheduled_at',
      header: 'Scheduled',
      render: (value) => new Date(value as string).toLocaleString(),
    },
    {
      key: 'interview_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' '),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value).replace('_', ' ')}</span>,
    },
    {
      key: 'score',
      header: 'Score',
      render: (value) => value ? (
        <span className={`score-indicator ${getScoreClass(value as number)}`}>
          {value}/5
        </span>
      ) : '',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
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
        <h1 className="page-title">Interviews</h1>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="btn btn-primary">
          + Schedule Interview
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All Statuses</option>
            {INTERVIEW_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">To Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
          />
        </div>
      </div>

      <DataTable
        data={interviews}
        columns={columns}
        loading={loading}
        emptyMessage="No interviews scheduled"
      />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingInterview ? 'Edit Interview' : 'Schedule Interview'}
              </h2>
            </div>
            <div className="modal-content">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Candidate ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.candidate_id}
                    onChange={(e) => setForm(prev => ({ ...prev, candidate_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Interviewer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.interviewer_name}
                    onChange={(e) => setForm(prev => ({ ...prev, interviewer_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Interviewer Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.interviewer_email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, interviewer_email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled At *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.scheduled_at}
                    onChange={(e) => setForm(prev => ({ ...prev, scheduled_at: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Interview Type *</label>
                    <select
                      className="form-select"
                      value={form.interview_type}
                      onChange={(e) => setForm(prev => ({ ...prev, interview_type: e.target.value as any }))}
                      required
                    >
                      {INTERVIEW_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status || 'scheduled'}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {INTERVIEW_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Meeting Link</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.meeting_link || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, meeting_link: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Score (1-5)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="5"
                    value={form.score || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, score: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Feedback</label>
                  <textarea
                    className="form-textarea"
                    value={form.feedback || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, feedback: e.target.value }))}
                    placeholder="Interview feedback..."
                  />
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button
                onClick={editingInterview ? handleEditInterview : handleCreateInterview}
                className="btn btn-primary"
              >
                {editingInterview ? 'Update' : 'Schedule'}
              </button>
            </div>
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