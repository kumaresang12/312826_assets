import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ExecutePage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/validations');
  }, [navigate]);
  return null;
}