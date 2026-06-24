import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { complete_onboarding_task } from '../api-client';
export default function CompletePage() {
  const { task_id } = useParams<{ task_id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (!task_id) {
      navigate('/dashboard');
      return;
    }
    const completeTask = async () => {
      try {
        await complete_onboarding_task(task_id);
        navigate('/dashboard', { state: { message: 'Task completed successfully!' } });
      } catch (e) {
        console.error(e);
        navigate('/dashboard');
      }
    };
    completeTask();
  }, [task_id, navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
        <h1 className="auth-title">Completing Task</h1>
        <p className="auth-subtitle">Please wait...</p>
      </div>
    </div>
  );
}