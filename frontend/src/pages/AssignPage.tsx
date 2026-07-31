import { useNavigate } from 'react-router-dom';
export default function AssignPage() {
  const navigate = useNavigate();
  return (
    <div>
      <h1 className="page-title">Assign Driver</h1>
      <p>Use the transport detail page to assign drivers to transports.</p>
      <button className="btn btn-primary" onClick={() => navigate('/transports')}>Go to Transports</button>
    </div>
  );
}