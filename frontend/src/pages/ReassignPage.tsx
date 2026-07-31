import { useNavigate } from 'react-router-dom';
export default function ReassignPage() {
  const navigate = useNavigate();
  return (
    <div>
      <h1 className="page-title">Reassign Transport</h1>
      <p>Use the transport detail page to reassign transports to different drivers.</p>
      <button className="btn btn-primary" onClick={() => navigate('/transports')}>Go to Transports</button>
    </div>
  );
}