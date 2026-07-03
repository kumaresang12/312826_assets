import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_assignments, start_assignment } from '../api-client';
import type { AssignmentResponse } from '../types';

export default function StartPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<AssignmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadAssignment = async () => {
      try {
        const response = await get_assignments({ page: 1 });
        const found = response.items.find(a => a.id === id);
        if (found) {
          setAssignment(found);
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

  const handleStart = async () => {
    if (!id || !assignment) return;
    try {
      setStarting(true);
      await start_assignment(id);
      navigate('/assignments');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!assignment) return <div>Assignment not found</div>;

  return (
    <div>
      <h1 className="page-title">Start Assignment</h1>
      <div className="card">
        <div className="card-body">
          <h3>{assignment.request_title}</h3>
          <p><strong>Technician:</strong> {assignment.technician_name}</p>
          <p><strong>Scheduled:</strong> {new Date(assignment.scheduled_date).toLocaleString()}</p>
          <p><strong>Status:</strong> {assignment.status}</p>
          
          <div style={{ marginTop: '2rem' }}>
            <button 
              className="btn btn-warning" 
              onClick={handleStart}
              disabled={starting || assignment.status !== 'scheduled'}
            >
              {starting ? 'Starting...' : 'Start Work'}
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate('/assignments')}
              style={{ marginLeft: '1rem' }}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}