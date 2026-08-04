import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function ApprovePage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/recommendations');
  }, [navigate]);

  return null;
}

export default ApprovePage;