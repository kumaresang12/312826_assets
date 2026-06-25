import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
function CheckOutPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/roster'); }, [navigate]);
  return null;
}
export default CheckOutPage;