import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_result, publish_result } from '../api-client';
import type { ResultResponse } from '../types';
export default function PublishPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<ResultResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_result(id);
        setResult(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handlePublish = async () => {
    if (!result) return;
    setPublishing(true);
    try {
      await publish_result(result.id);
      setToast('Result published successfully');
      setTimeout(() => navigate('/results'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPublishing(false);
    }
  };
  if (toast) setTimeout(() => setToast(null), 3000);
  if (loading) return <div className="loading">Loading...</div>;
  if (!result) return <div className="empty-state">Result not found.</div>;
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Publish Result</h1>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Student</div><div className="detail-value">{result.student_name}</div></div>
          <div className="detail-item"><div className="detail-label">Exam</div><div className="detail-value">{result.exam_name} ({result.exam_code})</div></div>
          <div className="detail-item"><div className="detail-label">Score</div><div className="detail-value">{result.score} / {result.max_score}</div></div>
          <div className="detail-item"><div className="detail-label">Percentage</div><div className="detail-value">{result.percentage.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">Passed</div><div className="detail-value"><span className={`pill ${result.passed ? 'pill-green' : 'pill-red'}`}>{result.passed ? 'Yes' : 'No'}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${result.status === 'published' ? 'pill-green' : 'pill-yellow'}`}>{result.status}</span></div></div>
        </div>
        {result.remarks && <div style={{ marginTop: '1rem' }}><div className="detail-label">Remarks</div><div className="detail-value">{result.remarks}</div></div>}
        <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/results')}>← Back</button>
          {result.status === 'pending' && (
            <button className="btn btn-primary" onClick={handlePublish} disabled={publishing}>
              {publishing ? 'Publishing...' : 'Publish Result'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}