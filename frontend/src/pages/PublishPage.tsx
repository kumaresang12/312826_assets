import { useState } from 'react'
import { publish_results } from '../api-client'
import type { ResultPublicationResponse, PublishRequest } from '../types'

export default function PublishPage() {
  const [resultId, setResultId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<ResultPublicationResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultId) return;

    setPublishing(true);
    try {
      const publishData: PublishRequest = scheduledAt ? { scheduled_at: scheduledAt } : {};
      const response = await publish_results(resultId, publishData);
      setResult(response);
      setToast(scheduledAt ? 'Results scheduled successfully' : 'Results published successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setPublishing(false);
    }
  };

  const handlePublishNow = () => {
    setScheduledAt('');
  };

  const handleSchedule = () => {
    const now = new Date();
    now.setHours(now.getHours() + 1);
    setScheduledAt(now.toISOString().slice(0, 16));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Publish Results</h1>
        <p className="page-subtitle">Publish validated results immediately or schedule for later</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Publish Options</h2>
        </div>

        <form onSubmit={handlePublish}>
          <div className="form-group">
            <label className="form-label">Result Publication ID *</label>
            <input
              type="text"
              className="form-input"
              value={resultId}
              onChange={(e) => setResultId(e.target.value)}
              placeholder="Enter result publication UUID"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Publishing Mode</label>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
              <button 
                type="button"
                className={`btn ${!scheduledAt ? 'btn-primary' : 'btn-secondary'}`}
                onClick={handlePublishNow}
              >
                Publish Now
              </button>
              <button 
                type="button"
                className={`btn ${scheduledAt ? 'btn-primary' : 'btn-secondary'}`}
                onClick={handleSchedule}
              >
                Schedule Publication
              </button>
            </div>
          </div>

          {scheduledAt && (
            <div className="form-group">
              <label className="form-label">Scheduled Date & Time</label>
              <input
                type="datetime-local"
                className="form-input"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
          )}

          <div style={{ 
            padding: '1rem', 
            background: 'var(--gray-50)', 
            borderRadius: '0.5rem',
            marginBottom: '1rem'
          }}>
            <h4 style={{ marginBottom: '0.5rem' }}>Publishing Information</h4>
            <ul style={{ paddingLeft: '1.5rem', color: 'var(--gray-600)' }}>
              <li>Ensure all data has been validated successfully</li>
              <li>Published results will be immediately visible to students</li>
              <li>Scheduled results will be published automatically at the specified time</li>
              <li>You can unpublish results if needed using the unpublish function</li>
            </ul>
          </div>

          <button 
            type="submit" 
            className="btn btn-success" 
            disabled={!resultId || publishing}
          >
            {publishing ? 'Processing...' : (scheduledAt ? 'Schedule Publication' : 'Publish Now')}
          </button>
        </form>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Publication Status</h2>
          </div>

          <div className="grid grid-2">
            <div>
              <div className="form-label">Title</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.title}</div>
            </div>
            <div>
              <div className="form-label">Current Status</div>
              <span className={`status-badge status-${result.status.toLowerCase()}`}>
                {result.status}
              </span>
            </div>
            <div>
              <div className="form-label">Total Students</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{result.total_students}</div>
            </div>
            <div>
              <div className="form-label">Exam Date</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>
                {new Date(result.exam_date).toLocaleDateString()}
              </div>
            </div>
          </div>

          {result.published_at && (
            <div style={{ marginTop: '1rem' }}>
              <div className="form-label">Published At</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--success-color)' }}>
                {new Date(result.published_at).toLocaleString()}
              </div>
            </div>
          )}

          {result.scheduled_at && !result.published_at && (
            <div style={{ marginTop: '1rem' }}>
              <div className="form-label">Scheduled For</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--warning-color)' }}>
                {new Date(result.scheduled_at).toLocaleString()}
              </div>
            </div>
          )}

          {result.status === 'PUBLISHED' && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: 'var(--success-color)', 
              color: 'white', 
              borderRadius: '0.5rem' 
            }}>
              ✓ Results are now live and accessible to students!
            </div>
          )}

          {result.status === 'SCHEDULED' && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: 'var(--warning-color)', 
              color: 'white', 
              borderRadius: '0.5rem' 
            }}>
              ⏱ Results are scheduled and will be published automatically
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}