import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function CommentsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/tickets');
  }, [navigate]);
  return null;
}