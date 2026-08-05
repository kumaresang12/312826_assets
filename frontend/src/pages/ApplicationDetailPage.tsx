import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, get_job_requisition } from '../api-client';
import type { ApplicationResponse, JobRequisitionResponse } from '../types';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [job, setJob] = useState<JobRequisitionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadApplication(id);
    }
  }, [id]);

  const loadApplication = async (appId: string) => {
    try {
      setLoading(true);
      const appResponse = await get_application(appId);
      setApplication(appResponse);
      
      if (appResponse.job_requisition_id) {
        const jobResponse = await get_job_requisition(appResponse.job_requisition_id);
        setJob(jobResponse);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading application...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="toast toast-error">Error: {error}</div>
        <button className="button" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  if (!application) {
    return <div>Application not found</div>;
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Details</h1>
        <div>
          <button className="button" onClick={() => navigate(-1)}>Back</button>
          <button className="button button-primary" onClick={() => navigate(`/applications`)}>Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h2 className="detail-section-title">Candidate Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Name</div>
            <div className="detail-field-value">{application.candidate_name}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Email</div>
            <div className="detail-field-value">{application.candidate_email}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Phone</div>
            <div className="detail-field-value">{application.candidate_phone || 'Not provided'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Resume URL</div>
            <div className="detail-field-value">
              {application.resume_url ? (
                <a href={application.resume_url} target="_blank" rel="noopener noreferrer">
                  View Resume
                </a>
              ) : (
                'Not provided'
              )}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Job Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Job Title</div>
            <div className="detail-field-value">{job ? job.title : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Department</div>
            <div className="detail-field-value">{job ? job.department : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Location</div>
            <div className="detail-field-value">{job ? job.location : 'Loading...'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Employment Type</div>
            <div className="detail-field-value">{job ? job.employment_type : 'Loading...'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Screening Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Screening Status</div>
            <div className="detail-field-value">
              <span className={getStatusClass(application.screening_status)}>{application.screening_status}</span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Score</div>
            <div className="detail-field-value">{application.screening_score || 'Not scored'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Screened By</div>
            <div className="detail-field-value">{application.screened_by || 'Not screened'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Screened At</div>
            <div className="detail-field-value">
              {application.screened_at ? formatDate(application.screened_at) : 'Not screened'}
            </div>
          </div>
        </div>

        {application.cover_letter && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Cover Letter</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {application.cover_letter}
              </div>
            </div>
          </div>
        )}

        {application.screening_comments && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Screening Comments</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {application.screening_comments}
              </div>
            </div>
          </div>
        )}

        <div className="detail-section">
          <h2 className="detail-section-title">Metadata</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Applied At</div>
            <div className="detail-field-value">{formatDate(application.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Updated At</div>
            <div className="detail-field-value">{formatDate(application.updated_at)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}