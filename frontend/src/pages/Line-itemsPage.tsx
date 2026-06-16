import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function LineItemsPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/claims'); }, [navigate]);
  return null;
}