import { useNavigate } from 'react-router-dom';
export default function CompletePage() {
  const navigate = useNavigate();
  return (
    <div className="card card-body">
      <h2>Assignment Completed</h2>
      <p>This page is accessed via the assignment detail page completion action.</p>
      <button className="btn btn-primary" onClick={() => navigate('/assignments')}>Back to Assignments</button>
    </div>
  );
}