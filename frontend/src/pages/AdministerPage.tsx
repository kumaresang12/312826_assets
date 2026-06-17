import { useNavigate } from 'react-router-dom';
export default function AdministerPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Administer Medication</h1>
      </div>
      <div className="card">
        <p>Medication administration is managed from the Medications page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/medications')}>Go to Medications</button>
      </div>
    </div>
  );
}