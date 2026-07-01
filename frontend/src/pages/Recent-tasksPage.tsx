import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function RecentTasksPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/tasks');
  }, [navigate]);
  return null;
}