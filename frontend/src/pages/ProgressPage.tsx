import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { update_training_progress } from '../api-client';
import type { TrainingProgressUpdate } from '../types';

export default function ProgressPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      navigate('/training-assignments');
    }
  }, [id, navigate]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    try {
      setLoading(true);
      const status = progress >= 100 ? 'COMPLETED' : 'IN_PROGRESS';
      const data: TrainingProgressUpdate = {
        progress_percentage: progress,
        status
      };
      
      await update_training_progress(id, data);
      setToast('Progress updated successfully');
      setTimeout(() => navigate('/training-assignments'), 1500);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Update Training Progress</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="section-card">
        <div className="section-content">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Progress Percentage</label>
              <input
                type="range"
                className="form-control"
                min="0"
                max="100"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
              />
              <div style={{ textAlign: 'center', marginTop: '0.5rem', fontSize: '1.25rem', fontWeight: 'bold' }}>
                {progress}%
              </div>
            </div>
            
            <div className="progress-bar" style={{ margin: '1.5rem 0' }}>
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Updating...' : 'Update Progress'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}