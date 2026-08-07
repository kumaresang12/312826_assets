import { useNavigate } from 'react-router-dom';
export default function ExtendPage() {
  const navigate = useNavigate();
  return (
    <div className="card card-body">
      <h2>Due Date Extended</h2>
      <p>This page is accessed via the assignment detail page extension action.</p>
      <button className="btn btn-primary" onClick={() => navigate('/assignments')}>Back to Assignments</button>
    </div>
  );
}