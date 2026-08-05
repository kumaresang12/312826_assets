import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_interview, get_application } from '../api-client';
import type { InterviewResponse, ApplicationResponse } from '../types';

export default function InterviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [interview, setInterview] = useState<InterviewResponse | null>(null);
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadInterview(id);
    }
  }, [id]);

  const loadInterview = async (interviewId: string) => {
    try {
      setLoading(true);
      const interviewResponse = await get_interview(interviewId);
      setInterview(interviewResponse);
      
      if (interviewResponse.application_id) {
        const appResponse = await get_application(interviewResponse.application_id);
        setApplication(appResponse);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading interview...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="toast toast-error">Error: {error}</div>
        <button className="button" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  if (!interview) {
    return <div>Interview not found</div>;
  }

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Interview Details</h1>
        <div>
          <button className="button" onClick={() => navigate(-1)}>Back</button>
          <button className="button button-primary" onClick={() => navigate(`/interviews`)}>Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h2 className="detail-section-title">Interview Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Type</div>
            <div className="detail-field-value">{interview.interview_type}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Scheduled At</div>
            <div className="detail-field-value">{formatDateTime(interview.scheduled_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Duration</div>
            <div className="detail-field-value">{interview.duration_minutes} minutes</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Status</div>
            <div className="detail-field-value">
              <span className={getStatusClass(interview.status)}>{interview.status}</span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Interviewer ID</div>
            <div className="detail-field-value">{interview.interviewer_id || 'Not assigned'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Candidate Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Name</div>
            <div className="detail-field-value">{application ? application.candidate_name : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Email</div>
            <div className="detail-field-value">{application ? application.candidate_email : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Phone</div>
            <div className="detail-field-value">{application?.candidate_phone || 'Not provided'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Meeting URL</div>
            <div className="detail-field-value">
              {interview.meeting_url ? (
                <a href={interview.meeting_url} target="_blank" rel="noopener noreferrer">
                  Join Meeting
                </a>
              ) : (
                'Not provided'
              )}
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Location</div>
            <div className="detail-field-value">{interview.location || 'Not specified'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Ratings & Feedback</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Technical Rating</div>
            <div className="detail-field-value">{interview.technical_rating || 'Not rated'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Communication Rating</div>
            <div className="detail-field-value">{interview.communication_rating || 'Not rated'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Problem Solving Rating</div>
            <div className="detail-field-value">{interview.problem_solving_rating || 'Not rated'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Cultural Fit Rating</div>
            <div className="detail-field-value">{interview.cultural_fit_rating || 'Not rated'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Overall Rating</div>
            <div className="detail-field-value">{interview.overall_rating || 'Not rated'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Recommendation</div>
            <div className="detail-field-value">{interview.recommendation || 'Not provided'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Feedback Submitted</div>
            <div className="detail-field-value">
              {interview.feedback_submitted_at ? formatDateTime(interview.feedback_submitted_at) : 'Not submitted'}
            </div>
          </div>
        </div>

        {interview.notes && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Interview Notes</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {interview.notes}
              </div>
            </div>
          </div>
        )}

        {interview.feedback_comments && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Feedback Comments</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {interview.feedback_comments}
              </div>
            </div>
          </div>
        )}

        {interview.evidence && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Supporting Evidence</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {interview.evidence}
              </div>
            </div>
          </div>
        )}

        <div className="detail-section">
          <h2 className="detail-section-title">Metadata</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Created At</div>
            <div className="detail-field-value">{formatDateTime(interview.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Updated At</div>
            <div className="detail-field-value">{formatDateTime(interview.updated_at)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}