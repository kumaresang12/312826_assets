import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ReadPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/notifications');
  }, [navigate]);
  return null;
}