import { useState } from 'react'
import { unpublish_results } from '../api-client'
import type { ResultPublicationResponse } from '../types'

export default function UnpublishPage() {
  const [resultId, setResultId] = useState('');
  const [unpublishing, setUnpublishing] = useState(false);
  const [result, setResult] = useState<ResultPublicationResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleUnpublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultId) return;

    if (!window.confirm('Are you sure you want to unpublish these results? This will make them inaccessible to students immediately.')) {
      return;
    }

    setUnpublishing(true);
    try {
      const response = await unpublish_results(resultId);
      setResult(response);
      setToast('Results unpublished successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUnpublishing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Unpublish Results</h1>
        <p className="page-subtitle">Emergency action to unpublish results and make them inaccessible to students</p>
      </div>

      <div style={{ 
        padding: '1rem', 
        background: '#fef2f2', 
        border: '1px solid #fecaca',
        borderRadius: '0.5rem',
        marginBottom: '1.5rem'
      }}>
        <h3 style={{ color: 'var(--error-color)', marginBottom: '0.5rem' }}>⚠️ Warning</h3>
        <p style={{ color: '#dc2626' }}>
          Unpublishing results will immediately make them inaccessible to students. 
          This action should only be used in emergency situations such as data errors or security concerns.
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Unpublish Results</h2>
        </div>

        <form onSubmit={handleUnpublish}>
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

          <div style={{ 
            padding: '1rem', 
            background: 'var(--gray-50)', 
            borderRadius: '0.5rem',
            marginBottom: '1rem'
          }}>
            <h4 style={{ marginBottom: '0.5rem' }}>Unpublishing Effects</h4>
            <ul style={{ paddingLeft: '1.5rem', color: 'var(--gray-600)' }}>
              <li>Results will be immediately removed from student access</li>
              <li>All student lookup requests will return "not found" errors</li>
              <li>The result publication status will change to "UNPUBLISHED"</li>
              <li>You can re-publish the results later if needed</li>
              <li>This action will be logged for audit purposes</li>
            </ul>
          </div>

          <button 
            type="submit" 
            className="btn btn-error" 
            disabled={!resultId || unpublishing}
          >
            {unpublishing ? 'Unpublishing...' : 'Unpublish Results'}
          </button>
        </form>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Unpublish Status</h2>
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
              <div className="form-label">Originally Published At</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>
                {new Date(result.published_at).toLocaleString()}
              </div>
            </div>
          )}

          {result.status === 'UNPUBLISHED' && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: 'var(--error-color)', 
              color: 'white', 
              borderRadius: '0.5rem' 
            }}>
              🚫 Results have been unpublished and are no longer accessible to students
            </div>
          )}

          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: '0.5rem' }}>
            <h4 style={{ marginBottom: '0.5rem' }}>Next Steps</h4>
            <ul style={{ paddingLeft: '1.5rem', color: 'var(--gray-600)' }}>
              <li>Review and fix any data issues that led to unpublishing</li>
              <li>Re-validate the data if necessary</li>
              <li>Use the Publish Results page to make results available again</li>
              <li>Notify stakeholders about the temporary unavailability</li>
            </ul>
          </div>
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