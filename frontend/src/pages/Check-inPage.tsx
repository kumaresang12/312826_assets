import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
function CheckInPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/roster'); }, [navigate]);
  return null;
}
export default CheckInPage;