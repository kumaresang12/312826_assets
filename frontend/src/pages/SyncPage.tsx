import { useState, useEffect } from 'react';
import { sync_students_from_sis, sync_attendance_to_sis, get_sync_job_status } from '../api-client';
import { SYNC_TYPE_OPTIONS } from '../types';
import type { SyncStudentsRequest, SyncAttendanceRequest, SyncJobResponse, SyncType } from '../types';
export default function SyncPage() {
  const [activeTab, setActiveTab] = useState<'students' | 'attendance'>('students');
  const [jobs, setJobs] = useState<SyncJobResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [studentsSyncData, setStudentsSyncData] = useState<SyncStudentsRequest>({
    sync_type: 'incremental',
    modified_since: null
  });
  const [attendanceSyncData, setAttendanceSyncData] = useState<SyncAttendanceRequest>({
    date_from: '',
    date_to: '',
    class_id: null
  });
  const [pollingJobs, setPollingJobs] = useState<Set<string>>(new Set());
  const handleSyncStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await sync_students_from_sis(studentsSyncData);
      setToast('Student sync initiated');
      setTimeout(() => setToast(null), 3000);
      setJobs([response, ...jobs]);
      startPolling(response.job_id);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleSyncAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await sync_attendance_to_sis(attendanceSyncData);
      setToast('Attendance sync initiated');
      setTimeout(() => setToast(null), 3000);
      setJobs([response, ...jobs]);
      startPolling(response.job_id);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const startPolling = (jobId: string) => {
    if (pollingJobs.has(jobId)) return;
    setPollingJobs(new Set(pollingJobs).add(jobId));
    const interval = setInterval(async () => {
      try {
        const updated = await get_sync_job_status(jobId);
        setJobs(prev => prev.map(j => j.job_id === jobId ? updated : j));
        if (updated.status === 'completed' || updated.status === 'failed') {
          clearInterval(interval);
          setPollingJobs(prev => {
            const next = new Set(prev);
            next.delete(jobId);
            return next;
          });
        }
      } catch (e) {
        clearInterval(interval);
      }
    }, 5000);
  };
  const handleRetry = async (job: SyncJobResponse) => {
    try {
      let response: SyncJobResponse;
      if (job.sync_type === 'students') {
        response = await sync_students_from_sis(studentsSyncData);
      } else {
        response = await sync_attendance_to_sis(attendanceSyncData);
      }
      setToast('Sync restarted');
      setTimeout(() => setToast(null), 3000);
      setJobs([response, ...jobs]);
      startPolling(response.job_id);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  return (
    <div>
      <h1 className="page-title">SIS Integration</h1>
      <div className="tabs">
        <button className={`tab ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')}>
          Sync Students
        </button>
        <button className={`tab ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')}>
          Sync Attendance
        </button>
      </div>
      {activeTab === 'students' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Sync Students from SIS</h2>
          </div>
          <form onSubmit={handleSyncStudents}>
            <div className="form-group">
              <label>Sync Type</label>
              <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
                {SYNC_TYPE_OPTIONS.map(t => (
                  <label key={t} className="checkbox-label">
                    <input type="radio" name="sync_type" value={t} checked={studentsSyncData.sync_type === t} onChange={(e) => setStudentsSyncData({ ...studentsSyncData, sync_type: e.target.value as SyncType })} />
                    {t}
                  </label>
                ))}
              </div>
            </div>
            {studentsSyncData.sync_type === 'incremental' && (
              <div className="form-group">
                <label>Modified Since</label>
                <input type="datetime-local" value={studentsSyncData.modified_since || ''} onChange={(e) => setStudentsSyncData({ ...studentsSyncData, modified_since: e.target.value })} />
              </div>
            )}
            <button type="submit">Sync Now</button>
          </form>
        </div>
      )}
      {activeTab === 'attendance' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Sync Attendance to SIS</h2>
          </div>
          <form onSubmit={handleSyncAttendance}>
            <div className="form-row">
              <div className="form-group">
                <label>Date From *</label>
                <input type="date" required value={attendanceSyncData.date_from} onChange={(e) => setAttendanceSyncData({ ...attendanceSyncData, date_from: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Date To *</label>
                <input type="date" required value={attendanceSyncData.date_to} onChange={(e) => setAttendanceSyncData({ ...attendanceSyncData, date_to: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Class ID (optional)</label>
              <input type="text" placeholder="Sync all classes if empty" value={attendanceSyncData.class_id || ''} onChange={(e) => setAttendanceSyncData({ ...attendanceSyncData, class_id: e.target.value || null })} />
            </div>
            <button type="submit">Sync Now</button>
          </form>
        </div>
      )}
      <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
        <div className="card-header">
          <h2 className="card-title">Sync History</h2>
        </div>
        {jobs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No sync jobs</div>
            <p>Start a sync using the form above.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Sync Type</th>
                <th>Direction</th>
                <th>Status</th>
                <th>Total Records</th>
                <th>Processed</th>
                <th>Failed</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.job_id}>
                  <td>{job.sync_type}</td>
                  <td>{job.direction}</td>
                  <td>
                    <span className={`pill ${job.status}`}>{job.status}</span>
                  </td>
                  <td>{job.total_records ?? 'N/A'}</td>
                  <td>{job.processed_records ?? 'N/A'}</td>
                  <td>{job.failed_records ?? 'N/A'}</td>
                  <td>{new Date(job.created_at).toLocaleString()}</td>
                  <td>
                    {job.status === 'failed' && (
                      <button className="icon-button ghost" onClick={() => handleRetry(job)}>
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}