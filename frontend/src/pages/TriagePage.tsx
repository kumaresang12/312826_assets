import { useNavigate } from 'react-router-dom';
export default function TriagePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Triage</h1>
      </div>
      <div className="card">
        <p>Triage assessments are performed from the patient detail page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/patients')}>Go to Patients</button>
      </div>
    </div>
  );
}