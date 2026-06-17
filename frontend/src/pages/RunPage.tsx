import { useNavigate } from 'react-router-dom';
export default function RunPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="card-body">
        <h2>Run Validation</h2>
        <p>To run a validation, navigate to the Validations page and click the "Run" button on any validation.</p>
        <button className="btn btn-primary" onClick={() => navigate('/validations')}>Go to Validations</button>
      </div>
    </div>
  );
}