import { useNavigate } from 'react-router-dom';
export default function CancelPage() {
  const navigate = useNavigate();
  return (
    <div>
      <h1 className="page-title">Cancel Transport</h1>
      <p>Use the transport detail page to cancel transports.</p>
      <button className="btn btn-primary" onClick={() => navigate('/transports')}>Go to Transports</button>
    </div>
  );
}