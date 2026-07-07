import React, { useState } from 'react';
import { import_attendance_data, get_import_status } from '../api-client';
import type { ImportJob } from '../types';
import { IMPORT_STRATEGY_OPTIONS } from '../types';

export default function ImportsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [strategy, setStrategy] = useState<string>('append');
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    try {
      const response = await import_attendance_data(file, strategy);
      setToast(`Import job ${response.job_id} created successfully`);
      
      // Poll for status updates
      const pollStatus = async (jobId: string) => {
        try {
          const jobStatus = await get_import_status(jobId);
          setJobs(prev => {
            const existing = prev.find(j => j.id === jobId);
            if (existing) {
              return prev.map(j => j.id === jobId ? jobStatus : j);
            } else {
              return [...prev, jobStatus];
            }
          });

          if (jobStatus.status === 'processing' || jobStatus.status === 'queued') {
            setTimeout(() => pollStatus(jobId), 2000);
          }
        } catch (error) {
          console.error('Failed to get job status:', error);
        }
      };

      pollStatus(response.job_id);
      setFile(null);
      if (e.target instanceof HTMLFormElement) {
        e.target.reset();
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'var(--success)';
      case 'failed': return 'var(--error)';
      case 'processing': return 'var(--warning)';
      case 'queued': return 'var(--gray-500)';
      default: return 'var(--gray-500)';
    }
  };

  const getProgressPercentage = (job: ImportJob) => {
    if (job.total_records === 0) return 0;
    return Math.round((job.processed_records / job.total_records) * 100);
  };

  return (
    <div>
      <h1 className="page-title">Data Import</h1>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Import Attendance Data</h3>
        <p style={{ marginBottom: '1.5rem', color: 'var(--gray-600)' }}>
          Upload a CSV or Excel file containing attendance records. The file should include columns for student ID, date, and status.
        </p>

        <form onSubmit={handleImport}>
          <div className="form-group">
            <label className="form-label">Select File</label>
            <input
              type="file"
              className="input"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Import Strategy</label>
            <select
              className="select"
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
            >
              {IMPORT_STRATEGY_OPTIONS.map(option => (
                <option key={option} value={option}>
                  {option === 'replace' ? 'Replace existing data' : 'Append to existing data'}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={!file || loading}>
            {loading ? 'Importing...' : 'Start Import'}
          </button>
        </form>
      </div>

      {jobs.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Import Jobs</h3>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {jobs.map(job => (
              <div key={job.id} style={{ padding: '1rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--border-radius)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ fontWeight: '600' }}>
                    {job.filename || `Job ${job.id.substring(0, 8)}`}
                  </div>
                  <div style={{ 
                    padding: '0.25rem 0.5rem', 
                    borderRadius: '9999px', 
                    fontSize: '0.75rem', 
                    fontWeight: '500',
                    backgroundColor: getStatusColor(job.status) + '20',
                    color: getStatusColor(job.status)
                  }}>
                    {job.status}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Total Records</div>
                    <div style={{ fontWeight: '600' }}>{job.total_records}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Processed</div>
                    <div style={{ fontWeight: '600' }}>{job.processed_records}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Errors</div>
                    <div style={{ fontWeight: '600', color: job.error_count > 0 ? 'var(--error)' : 'inherit' }}>
                      {job.error_count}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>Progress</div>
                    <div style={{ fontWeight: '600' }}>{getProgressPercentage(job)}%</div>
                  </div>
                </div>

                {job.total_records > 0 && (
                  <div style={{ 
                    width: '100%', 
                    height: '8px', 
                    backgroundColor: 'var(--gray-200)', 
                    borderRadius: '4px',
                    marginBottom: '0.5rem'
                  }}>
                    <div style={{ 
                      width: `${getProgressPercentage(job)}%`, 
                      height: '100%', 
                      backgroundColor: getStatusColor(job.status),
                      borderRadius: '4px',
                      transition: 'width 0.3s'
                    }}></div>
                  </div>
                )}

                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                  Created: {new Date(job.created_at).toLocaleString()}
                  {job.completed_at && (
                    <> • Completed: {new Date(job.completed_at).toLocaleString()}</>
                  )}
                </div>

                {job.error_details && job.error_details.length > 0 && (
                  <div style={{ marginTop: '0.5rem', padding: '0.5rem', backgroundColor: '#fee2e2', borderRadius: 'var(--border-radius)' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--error)', marginBottom: '0.25rem' }}>
                      Errors:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '1rem' }}>
                      {job.error_details.slice(0, 3).map((error, index) => (
                        <li key={index} style={{ fontSize: '0.75rem', color: 'var(--error)' }}>
                          {error}
                        </li>
                      ))}
                      {job.error_details.length > 3 && (
                        <li style={{ fontSize: '0.75rem', color: 'var(--error)' }}>
                          ... and {job.error_details.length - 3} more errors
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('failed') ? 'error' : ''}`}>
          {toast}
          <button
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}