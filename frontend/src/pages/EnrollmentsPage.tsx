import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
function EnrollmentsPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/classes'); }, [navigate]);
  return null;
}
export default EnrollmentsPage;