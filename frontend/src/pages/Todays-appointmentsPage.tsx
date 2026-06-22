import { useNavigate } from 'react-router-dom';
export default function TodaysAppointmentsPage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Today's Appointments</h1></div>
      <div className="card">
        <p>View today's appointments from the Dashboard or filter by today's date on the Appointments page.</p>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Go to Dashboard</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/appointments?start_date=${today}&end_date=${today}`)}>Filter Appointments</button>
        </div>
      </div>
    </div>
  );
}