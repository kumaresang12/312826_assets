import { useNavigate } from 'react-router-dom';
export default function CancelPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Cancel Appointment</h1></div>
      <div className="card">
        <p>To cancel an appointment, go to the Appointments page and click the cancel icon on the desired appointment.</p>
        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/appointments')}>Go to Appointments</button>
      </div>
    </div>
  );
}