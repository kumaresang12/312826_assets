import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function ExecutivePage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/dashboard');
  }, [navigate]);

  return null;
}

export default ExecutivePage;