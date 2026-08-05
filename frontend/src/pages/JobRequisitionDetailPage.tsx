import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_job_requisition } from '../api-client';
import type { JobRequisitionResponse } from '../types';

export default function JobRequisitionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobRequisitionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadJob(id);
    }
  }, [id]);

  const loadJob = async (jobId: string) => {
    try {
      setLoading(true);
      const response = await get_job_requisition(jobId);
      setJob(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading job requisition...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="toast toast-error">Error: {error}</div>
        <button className="button" onClick={() => navigate(-1)}>Back</button>
      </div>
    );
  }

  if (!job) {
    return <div>Job requisition not found</div>;
  }

  const formatSalaryRange = (min: number, max: number) => {
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Job Requisition Details</h1>
        <div>
          <button className="button" onClick={() => navigate(-1)}>Back</button>
          <button className="button button-primary" onClick={() => navigate(`/job-requisitions`)}>Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h2 className="detail-section-title">Basic Information</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">ATN Number</div>
            <div className="detail-field-value">{job.atn_number || 'Not assigned'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Title</div>
            <div className="detail-field-value">{job.title}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Department</div>
            <div className="detail-field-value">{job.department}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Location</div>
            <div className="detail-field-value">{job.location}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Employment Type</div>
            <div className="detail-field-value">{job.employment_type}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Status</div>
            <div className="detail-field-value">
              <span className={getStatusClass(job.status)}>{job.status}</span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h2 className="detail-section-title">Compensation & Timeline</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Salary Range</div>
            <div className="detail-field-value">{formatSalaryRange(job.salary_min, job.salary_max)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Target Start Date</div>
            <div className="detail-field-value">{job.target_start_date || 'Not specified'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Hiring Manager ID</div>
            <div className="detail-field-value">{job.hiring_manager_id || 'Not assigned'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Recruiter ID</div>
            <div className="detail-field-value">{job.recruiter_id || 'Not assigned'}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Published At</div>
            <div className="detail-field-value">{job.published_at ? formatDate(job.published_at) : 'Not published'}</div>
          </div>
        </div>

        <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
          <h2 className="detail-section-title">Job Description</h2>
          <div className="detail-field">
            <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
              {job.description}
            </div>
          </div>
        </div>

        {job.requirements && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h2 className="detail-section-title">Requirements</h2>
            <div className="detail-field">
              <div className="detail-field-value" style={{ whiteSpace: 'pre-wrap' }}>
                {job.requirements}
              </div>
            </div>
          </div>
        )}

        <div className="detail-section">
          <h2 className="detail-section-title">Metadata</h2>
          
          <div className="detail-field">
            <div className="detail-field-label">Created At</div>
            <div className="detail-field-value">{formatDate(job.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-field-label">Updated At</div>
            <div className="detail-field-value">{formatDate(job.updated_at)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}