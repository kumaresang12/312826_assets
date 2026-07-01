import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SubmitPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/applications');
  }, [navigate]);
  return null;
}