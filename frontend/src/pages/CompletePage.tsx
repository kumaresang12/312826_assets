import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_assignments, complete_assignment } from '../api-client';
import type { AssignmentResponse, AssignmentComplete } from '../types';

export default function CompletePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<AssignmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<AssignmentComplete>({
    actual_hours: 1,
    photo_urls: []
  });

  useEffect(() => {
    if (!id) return;
    const loadAssignment = async () => {
      try {
        const response = await get_assignments({ page: 1 });
        const found = response.items.find(a => a.id === id);
        if (found) {
          setAssignment(found);
          setForm({
            actual_hours: found.estimated_hours || 1,
            completion_notes: '',
            photo_urls: []
          });
        } else {
          setError('Assignment not found');
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadAssignment();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !assignment) return;
    
    try {
      setSubmitting(true);
      await complete_assignment(id, form);
      navigate('/assignments');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!assignment) return <div>Assignment not found</div>;

  return (
    <div>
      <h1 className="page-title">Complete Assignment</h1>
      <div className="card">
        <div className="card-body">
          <h3>{assignment.request_title}</h3>
          <p><strong>Technician:</strong> {assignment.technician_name}</p>
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Actual Hours *</label>
              <input 
                className="form-input"
                type="number"
                min="0.1"
                step="0.1"
                value={form.actual_hours}
                onChange={(e) => setForm({...form, actual_hours: Number(e.target.value)})}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Completion Notes</label>
              <textarea 
                className="form-input"
                rows={4}
                value={form.completion_notes || ''}
                onChange={(e) => setForm({...form, completion_notes: e.target.value})}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Photo URLs (JSON array)</label>
              <textarea 
                className="form-input"
                rows={3}
                placeholder='["https://example.com/photo1.jpg"]'
                value={JSON.stringify(form.photo_urls)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setForm({...form, photo_urls: Array.isArray(parsed) ? parsed : []});
                  } catch {
                    // Invalid JSON, keep current state
                  }
                }}
              />
            </div>
            
            <div style={{ marginTop: '2rem' }}>
              <button 
                type="submit" 
                className="btn btn-success"
                disabled={submitting || assignment.status !== 'in_progress'}
              >
                {submitting ? 'Completing...' : 'Complete Assignment'}
              </button>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => navigate('/assignments')}
                style={{ marginLeft: '1rem' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}