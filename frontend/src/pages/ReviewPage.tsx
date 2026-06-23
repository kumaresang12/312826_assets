import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ReviewPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/checkpoints');
  }, [navigate]);
  return null;
}