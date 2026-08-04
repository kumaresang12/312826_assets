import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function AcknowledgePage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/anomalies');
  }, [navigate]);

  return null;
}

export default AcknowledgePage;